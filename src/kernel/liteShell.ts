import type { Terminal } from '@xterm/xterm';
import {
  GUEST_HOME_ROOT,
  homeFs,
  resolveHomePath,
  toGuestPath,
} from '../fs/homeFs';
import { HOST_COMMAND_NAMES, runHostCommand } from './hostCommands';
import { kernelManager } from './kernelManager';

export interface LiteShellOptions {
  term: Terminal;
  onBootRequested?: () => void;
  reason?: string;
}

function tokenize(line: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let escape = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

function writeOut(term: Terminal, text: string): void {
  term.write(text.replace(/\r?\n/g, '\r\n'));
}

export class LiteShellSession {
  private cwd = '/';
  private buffer = '';
  private history: string[] = [];
  private historyIndex = -1;
  private running = false;
  private disposed = false;
  private term: Terminal;
  private onBootRequested?: () => void;
  private dataSub: { dispose: () => void };

  constructor(options: LiteShellOptions) {
    this.term = options.term;
    this.onBootRequested = options.onBootRequested;

    writeOut(
      this.term,
      [
        '\x1b[1;36mWayne’s Computer — Lite Shell\x1b[0m',
        'Type \x1b[1mhelp\x1b[0m, \x1b[1mneofetch\x1b[0m, \x1b[1mwayne\x1b[0m, or \x1b[1mboot\x1b[0m (to wake full Alpine Linux).',
        '',
      ].join('\n'),
    );
    this.prompt();

    this.dataSub = this.term.onData((chunk) => {
      if (this.disposed) return;
      void this.handleInput(chunk);
    });
  }

  runCommandLine(cmd: string): void {
    if (this.disposed || this.running) return;
    this.term.write(`${cmd}\r\n`);
    this.buffer = '';
    void this.executeLine(cmd);
  }

  dispose(): void {
    this.disposed = true;
    this.dataSub.dispose();
  }

  private prompt(): void {
    if (this.disposed) return;
    const displayPath = this.cwd === '/' ? '~' : `~${this.cwd}`;
    this.term.write(
      `\x1b[1;32mwayne@platinum9\x1b[0m:\x1b[1;34m${displayPath}\x1b[0m$ `,
    );
  }

  private replaceLine(next: string): void {
    while (this.buffer.length > 0) {
      this.term.write('\b \b');
      this.buffer = this.buffer.slice(0, -1);
    }
    this.buffer = next;
    this.term.write(next);
  }

  private async handleInput(chunk: string): Promise<void> {
    if (this.running) {
      if (chunk === '\x03') {
        this.term.write('^C\r\n');
      }
      return;
    }

    if (chunk === '\x1b[A') {
      if (this.history.length === 0) return;
      if (this.historyIndex === -1) {
        this.historyIndex = this.history.length - 1;
      } else if (this.historyIndex > 0) {
        this.historyIndex -= 1;
      }
      this.replaceLine(this.history[this.historyIndex] ?? '');
      return;
    }
    if (chunk === '\x1b[B') {
      if (this.historyIndex === -1) return;
      if (this.historyIndex < this.history.length - 1) {
        this.historyIndex += 1;
        this.replaceLine(this.history[this.historyIndex] ?? '');
      } else {
        this.historyIndex = -1;
        this.replaceLine('');
      }
      return;
    }
    if (chunk === '\x0c') {
      this.term.clear();
      this.prompt();
      this.term.write(this.buffer);
      return;
    }
    if (chunk === '\x03') {
      this.buffer = '';
      this.term.write('^C\r\n');
      this.prompt();
      return;
    }

    for (const ch of chunk) {
      if (ch === '\r' || ch === '\n') {
        const line = this.buffer;
        this.buffer = '';
        this.historyIndex = -1;
        this.term.write('\r\n');
        await this.executeLine(line);
        return;
      }
      if (ch === '\x7f' || ch === '\b') {
        if (this.buffer.length > 0) {
          this.buffer = this.buffer.slice(0, -1);
          this.term.write('\b \b');
        }
        continue;
      }
      if (ch >= ' ') {
        this.buffer += ch;
        this.term.write(ch);
      }
    }
  }

  private async executeLine(raw: string): Promise<void> {
    const trimmed = raw.trim();
    if (!trimmed) {
      this.prompt();
      return;
    }
    this.history.push(trimmed);
    this.running = true;
    try {
      const segments = trimmed.split(/\s*&&\s*/);
      for (const segment of segments) {
        const ok = await this.executeSingle(segment.trim());
        if (!ok) break;
      }
    } finally {
      this.running = false;
      if (!this.disposed) this.prompt();
    }
  }

  private async executeSingle(segment: string): Promise<boolean> {
    if (!segment) return true;

    let redirectMode: 'write' | 'append' | null = null;
    let redirectTarget: string | null = null;
    let cmdPart = segment;

    const appendMatch = segment.match(/^(.*?)\s*>>\s*(\S+)\s*$/);
    const writeMatch = !appendMatch
      ? segment.match(/^(.*?)\s*>\s*(\S+)\s*$/)
      : null;

    if (appendMatch) {
      cmdPart = appendMatch[1];
      redirectMode = 'append';
      redirectTarget = appendMatch[2];
    } else if (writeMatch) {
      cmdPart = writeMatch[1];
      redirectMode = 'write';
      redirectTarget = writeMatch[2];
    }

    const tokens = tokenize(cmdPart);
    const [cmd, ...args] = tokens;
    if (!cmd) return true;

    const emit = (text: string) => {
      if (redirectMode && redirectTarget) {
        const resolved = resolveHomePath(this.cwd, redirectTarget);
        if (redirectMode === 'append') {
          homeFs.appendText(resolved, text);
        } else {
          homeFs.writeText(resolved, text);
        }
      } else {
        writeOut(this.term, text);
      }
    };

    const hostResult = await runHostCommand(
      cmd,
      args,
      kernelManager.getRuntimeSummary(),
      toGuestPath(this.cwd),
    );
    if (hostResult) {
      if (hostResult.stdout) emit(hostResult.stdout);
      if (hostResult.stderr) writeOut(this.term, hostResult.stderr);
      return (hostResult.exitCode ?? 0) === 0;
    }

    switch (cmd) {
      case 'help': {
        emit(
          [
            '',
            '  \x1b[1mDesktop & Personal Commands\x1b[0m',
            `  ${HOST_COMMAND_NAMES.join(', ')}`,
            '',
            '  \x1b[1mShell Builtins (/home/wayne)\x1b[0m',
            '  ls [-a|-l], cd, pwd, cat, echo, touch, mkdir, rm, mv, uname, whoami, date, history, clear, boot',
            '',
          ].join('\n'),
        );
        return true;
      }

      case 'boot': {
        if (!this.onBootRequested) {
          writeOut(this.term, 'Alpine Linux boot is not attached here.\n');
          return false;
        }
        this.onBootRequested();
        return true;
      }

      case 'clear': {
        this.term.clear();
        return true;
      }

      case 'pwd': {
        emit(`${toGuestPath(this.cwd)}\n`);
        return true;
      }

      case 'whoami': {
        emit('wayne\n');
        return true;
      }

      case 'date': {
        emit(`${new Date().toString()}\n`);
        return true;
      }

      case 'uname': {
        if (args.includes('-a')) {
          emit(
            'Platinum9 wayne 7.3.8-wasm-lite #1 WebAssembly aarch64 GNU/Linux (Lite Shell)\n',
          );
        } else {
          emit('Linux\n');
        }
        return true;
      }

      case 'history': {
        emit(
          `${this.history.map((item, idx) => `  ${idx + 1}  ${item}`).join('\n')}\n`,
        );
        return true;
      }

      case 'echo': {
        emit(`${args.join(' ')}\n`);
        return true;
      }

      case 'ls': {
        let showHidden = false;
        let longFmt = false;
        const targets: string[] = [];
        for (const arg of args) {
          if (arg.startsWith('-')) {
            if (arg.includes('a')) showHidden = true;
            if (arg.includes('l')) longFmt = true;
          } else {
            targets.push(arg);
          }
        }
        const target = targets[0]
          ? resolveHomePath(this.cwd, targets[0])
          : this.cwd;
        if (!homeFs.exists(target)) {
          writeOut(this.term, `ls: ${targets[0]}: No such file or directory\n`);
          return false;
        }
        if (homeFs.isFile(target)) {
          emit(`${targets[0] ?? target}\n`);
          return true;
        }
        const entries = homeFs.listEntries(target, showHidden);
        if (longFmt) {
          const rows = entries.map((e) => {
            const kind = e.isDir ? 'drwxr-xr-x' : '-rw-r--r--';
            const size = String(e.size).padStart(6);
            const label = e.isDir ? `\x1b[1;34m${e.name}/\x1b[0m` : e.name;
            return `${kind}  wayne  ${size}  ${label}`;
          });
          emit(`${rows.join('\n')}\n`);
        } else {
          const labels = entries.map((e) =>
            e.isDir ? `\x1b[1;34m${e.name}/\x1b[0m` : e.name,
          );
          emit(`${labels.join('  ')}\n`);
        }
        return true;
      }

      case 'cd': {
        const dest = args[0] ? resolveHomePath(this.cwd, args[0]) : '/';
        if (!homeFs.isDir(dest)) {
          writeOut(
            this.term,
            `cd: ${args[0] ?? GUEST_HOME_ROOT}: Not a directory\n`,
          );
          return false;
        }
        this.cwd = dest;
        return true;
      }

      case 'cat': {
        if (args.length === 0) {
          writeOut(this.term, 'Usage: cat <file>\n');
          return false;
        }
        for (const arg of args) {
          const resolved = resolveHomePath(this.cwd, arg);
          if (!homeFs.isFile(resolved)) {
            writeOut(this.term, `cat: ${arg}: No such file\n`);
            return false;
          }
          const content = homeFs.readText(resolved);
          emit(content.endsWith('\n') ? content : `${content}\n`);
        }
        return true;
      }

      case 'touch': {
        if (args.length === 0) {
          writeOut(this.term, 'Usage: touch <file>\n');
          return false;
        }
        for (const arg of args) {
          const resolved = resolveHomePath(this.cwd, arg);
          if (!homeFs.exists(resolved)) {
            homeFs.writeText(resolved, '');
          }
        }
        return true;
      }

      case 'mkdir': {
        const paths = args.filter((a) => !a.startsWith('-'));
        if (paths.length === 0) {
          writeOut(this.term, 'Usage: mkdir <dir>\n');
          return false;
        }
        for (const arg of paths) {
          homeFs.mkdir(resolveHomePath(this.cwd, arg));
        }
        return true;
      }

      case 'rm': {
        const paths = args.filter((a) => !a.startsWith('-'));
        const recursive = args.some(
          (a) => a.startsWith('-') && (a.includes('r') || a.includes('R')),
        );
        if (paths.length === 0) {
          writeOut(this.term, 'Usage: rm [-r] <path>\n');
          return false;
        }
        for (const arg of paths) {
          const resolved = resolveHomePath(this.cwd, arg);
          try {
            homeFs.remove(resolved, recursive);
          } catch (error) {
            writeOut(
              this.term,
              `rm: ${arg}: ${error instanceof Error ? error.message : String(error)}\n`,
            );
            return false;
          }
        }
        return true;
      }

      case 'mv': {
        if (args.length < 2) {
          writeOut(this.term, 'Usage: mv <from> <to>\n');
          return false;
        }
        try {
          homeFs.move(
            resolveHomePath(this.cwd, args[0]),
            resolveHomePath(this.cwd, args[1]),
          );
          return true;
        } catch (error) {
          writeOut(
            this.term,
            `mv: ${error instanceof Error ? error.message : String(error)}\n`,
          );
          return false;
        }
      }

      default:
        writeOut(
          this.term,
          `${cmd}: command not found in Lite Shell. Type \`help\` or \`boot\` for full Alpine Linux.\n`,
        );
        return false;
    }
  }
}
