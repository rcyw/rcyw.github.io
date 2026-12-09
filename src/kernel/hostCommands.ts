import type { CommandsOption, HostCommandContext } from 'unkernel';
import { homeFs, resolveHomePath, toGuestPath } from '../fs/homeFs';
import {
  preferencesStore,
  WALLPAPERS,
  type WallpaperId,
} from '../state/preferences';
import { desktopBridge } from './desktopBridge';

export interface KernelRuntimeSummary {
  mode: 'alpine' | 'lite';
  kernelLabel: string;
  memoryMiB?: number;
  uptimeMs?: number;
  jitCompiled?: number;
  cpus?: number;
  wisp?: string | null;
  persistentDisk?: boolean;
  crossOriginIsolated?: boolean;
}

export interface CommandRunResult {
  stdout: string;
  stderr?: string;
  exitCode?: number;
}

const KNOWN_APPS: Record<string, { appId: string; title?: string }> = {
  welcome: { appId: 'welcome' },
  home: { appId: 'welcome' },
  finder: { appId: 'finder' },
  files: { appId: 'finder' },
  hd: { appId: 'finder' },
  terminal: { appId: 'terminal' },
  term: { appId: 'terminal' },
  appearance: { appId: 'appearance' },
  settings: { appId: 'appearance' },
  about: { appId: 'about' },
};

const KNOWN_LINKS: Record<string, { label: string; url: string }> = {
  desk: { label: "Wayne's Desk", url: 'https://me.rcyw.fun/desk/' },
  blog: { label: "Wayne's Desk", url: 'https://me.rcyw.fun/desk/' },
  'cofy-x': { label: 'cofy-x', url: 'https://github.com/cofy-x' },
  cofy: { label: 'cofy-x', url: 'https://github.com/cofy-x' },
  github: { label: 'GitHub (@rcyw)', url: 'https://github.com/rcyw' },
  unkernel: { label: 'unkernel', url: 'https://github.com/pithings/unkernel' },
};

function formatUptime(ms?: number): string {
  if (!ms || ms < 0) return '0s';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  const hrs = Math.floor(mins / 60);
  if (hrs === 0) return `${mins}m ${secs}s`;
  return `${hrs}h ${mins % 60}m`;
}

function renderNeofetch(runtime: KernelRuntimeSummary): string {
  const prefs = preferencesStore.getSnapshot();
  const desktop = desktopBridge.getDesktop();
  const openCount = desktop?.windows.length ?? 0;
  const fsSummary = homeFs.countSummary();
  const resolution = `${window.innerWidth}x${window.innerHeight}`;

  const art = [
    '  +-----------------------+  ',
    '  |  ==================   |  ',
    '  |  |  [:]  os 9  x  |   |  ',
    '  |  |   ( o> Linux ) |   |  ',
    '  |  |   //\\  wasm   |   |  ',
    '  |  |   V_/_        |   |  ',
    '  |  ==================   |  ',
    '  |   [===]        (o)    |  ',
    '  +-----------------------+  ',
    '     /=================\\     ',
  ];

  const info = [
    '\x1b[1;36mwayne\x1b[0m@\x1b[1;35mplatinum9\x1b[0m',
    '---------------------------',
    `\x1b[1mOS:\x1b[0m      ${runtime.mode === 'alpine' ? 'Alpine Linux 3.24 (on Platinum 9)' : 'Platinum 9 Web (Lite Shell)'}`,
    `\x1b[1mKernel:\x1b[0m  ${runtime.kernelLabel}`,
    `\x1b[1mShell:\x1b[0m   ${runtime.mode === 'alpine' ? 'ash / BusyBox + Host Commands' : 'Built-in JS Lite Shell'}`,
    `\x1b[1mWM:\x1b[0m      Platinum 9 · ${openCount} open window${openCount === 1 ? '' : 's'}`,
    `\x1b[1mTheme:\x1b[0m   ${prefs.wallpaper} · Chicago Kare + Inter`,
    `\x1b[1mDisplay:\x1b[0m ${resolution}`,
    `\x1b[1mMemory:\x1b[0m  ${runtime.memoryMiB ? `${runtime.memoryMiB} MiB guest RAM` : 'Browser heap (kernel sleeping)'}`,
    `\x1b[1mHome:\x1b[0m    /home/wayne (${fsSummary.files} files, ${fsSummary.dirs} dirs)`,
    `\x1b[1mStorage:\x1b[0m ${runtime.persistentDisk ? 'IndexedDB ext4 overlay (/data persisted)' : 'RAM overlay + localStorage /home/wayne'}`,
    `\x1b[1mUptime:\x1b[0m  ${formatUptime(runtime.uptimeMs)}`,
  ];

  const lines: string[] = [''];
  if (window.innerWidth < 600) {
    for (const row of art) lines.push(row.trimEnd());
    lines.push('');
    for (const row of info) lines.push(`  ${row}`);
  } else {
    const count = Math.max(art.length, info.length);
    for (let i = 0; i < count; i += 1) {
      const left = art[i] ?? '                             ';
      const right = info[i] ?? '';
      lines.push(`${left}${right}`);
    }
  }
  lines.push('');
  return `${lines.join('\n')}\n`;
}

export async function runHostCommand(
  name: string,
  args: readonly string[],
  runtime: KernelRuntimeSummary,
  cwd = '/home/wayne',
): Promise<CommandRunResult | null> {
  switch (name) {
    case 'wayne': {
      return {
        stdout: [
          '',
          '  \x1b[1mHi, I’m Wayne (@rcyw).\x1b[0m',
          '  I build open-source tools and infrastructure for people working with AI agents.',
          '',
          '  \x1b[1mProjects & Links\x1b[0m',
          '  - Wayne’s Desk  https://me.rcyw.fun/desk/       (run: open desk)',
          '  - cofy-x        https://github.com/cofy-x      (run: open cofy-x)',
          '  - GitHub        https://github.com/rcyw        (run: open github)',
          '',
          '  \x1b[2mTip: try `neofetch`, `wallpaper bondi`, `alert "hi"`, `win ls`, or `ls -la /home/wayne/secrets`\x1b[0m',
          '',
        ].join('\n'),
      };
    }

    case 'cofy': {
      return {
        stdout: [
          '',
          '  \x1b[1mcofy-x — Coordination Fly X\x1b[0m',
          '  Open-source tools and infrastructure for human–agent collaboration.',
          '',
          '  Focus areas:',
          '  1. Workspaces & collaboration',
          '  2. Execution infrastructure',
          '  3. Tools & experiments',
          '',
          '  Explore: https://github.com/cofy-x  (run `open cofy-x`)',
          '',
        ].join('\n'),
      };
    }

    case 'neofetch': {
      return { stdout: renderNeofetch(runtime) };
    }

    case 'wallpaper': {
      const target = args[0]?.toLowerCase();
      const validIds = WALLPAPERS.map((w) => w.id);
      if (!target || target === 'ls' || target === '--list') {
        const current = preferencesStore.getSnapshot().wallpaper;
        const list = WALLPAPERS.map(
          (w) =>
            `  ${w.id === current ? '*' : ' '} ${w.id.padEnd(10)} ${w.label} — ${w.description}`,
        ).join('\n');
        return {
          stdout: `Available wallpapers:\n${list}\n\nUsage: wallpaper <name>\n`,
        };
      }
      if (!validIds.includes(target as WallpaperId)) {
        return {
          stdout: '',
          stderr: `Unknown wallpaper "${target}". Choose one of: ${validIds.join(', ')}\n`,
          exitCode: 1,
        };
      }
      preferencesStore.update({ wallpaper: target as WallpaperId });
      return {
        stdout: `Desktop wallpaper changed to "${target}".\n`,
      };
    }

    case 'alert': {
      const message =
        args.join(' ').trim() || 'Hello from Linux running inside Mac OS 9!';
      const desktop = desktopBridge.getDesktop();
      if (!desktop) {
        return {
          stdout: '',
          stderr: 'Desktop UI is not ready.\n',
          exitCode: 1,
        };
      }
      void desktop.dialog({
        title: 'Message from Terminal',
        message,
        buttons: [{ label: 'OK', value: 'ok', default: true }],
      });
      return { stdout: `Alert displayed: "${message}"\n` };
    }

    case 'open': {
      const rawTarget = args[0];
      if (!rawTarget) {
        return {
          stdout:
            'Usage: open <desk|cofy-x|github|welcome|finder|terminal|appearance|about|path>\n',
        };
      }
      const lower = rawTarget.toLowerCase();
      const link = KNOWN_LINKS[lower];
      if (link) {
        desktopBridge.openExternal(link.url);
        return { stdout: `Opening ${link.label} (${link.url})...\n` };
      }

      const desktop = desktopBridge.getDesktop();
      if (!desktop) {
        return {
          stdout: '',
          stderr: 'Desktop UI is not ready.\n',
          exitCode: 1,
        };
      }

      const app = KNOWN_APPS[lower];
      if (app) {
        desktop.openApp(app.appId);
        return { stdout: `Opened ${app.appId}.\n` };
      }

      const relativeCwd = cwd.startsWith('/home/wayne')
        ? cwd.slice('/home/wayne'.length) || '/'
        : '/';
      const resolved = resolveHomePath(relativeCwd, rawTarget);
      if (homeFs.isDir(resolved)) {
        desktop.openApp('finder', { path: resolved });
        return {
          stdout: `Opened folder ${toGuestPath(resolved)} in Finder.\n`,
        };
      }
      if (homeFs.isFile(resolved)) {
        desktop.openApp('notes', { path: resolved });
        return {
          stdout: `Opened file ${toGuestPath(resolved)} in SimpleText.\n`,
        };
      }
      return {
        stdout: '',
        stderr: `open: "${rawTarget}" not found (try desk, cofy-x, finder, about, or a file in /home/wayne)\n`,
        exitCode: 1,
      };
    }

    case 'win': {
      const desktop = desktopBridge.getDesktop();
      if (!desktop) {
        return {
          stdout: '',
          stderr: 'Desktop UI is not ready.\n',
          exitCode: 1,
        };
      }
      const sub = (args[0] ?? 'ls').toLowerCase();
      if (sub === 'ls' || sub === 'list') {
        if (desktop.windows.length === 0) {
          return { stdout: 'No open windows.\n' };
        }
        const rows = desktop.windows.map((w) => {
          const active = w.id === desktop.activeWindowId ? '*' : ' ';
          const state = w.shaded ? ' [shaded]' : w.zoomed ? ' [zoomed]' : '';
          return `${active} ${w.id.padEnd(18)} ${w.appId.padEnd(12)} ${w.title}${state}`;
        });
        return { stdout: `${rows.join('\n')}\n` };
      }
      if (sub === 'open' && args[1]) {
        const mapped = KNOWN_APPS[args[1].toLowerCase()];
        if (!mapped) {
          return {
            stdout: '',
            stderr: `Unknown app "${args[1]}". Try: welcome, finder, terminal, appearance, about\n`,
            exitCode: 1,
          };
        }
        const id = desktop.openApp(mapped.appId);
        return { stdout: `Opened window ${id} (${mapped.appId}).\n` };
      }
      if (sub === 'focus' && args[1]) {
        const match = desktop.windows.find(
          (w) => w.id === args[1] || w.appId === args[1],
        );
        if (!match) {
          return {
            stdout: '',
            stderr: `Window "${args[1]}" not found.\n`,
            exitCode: 1,
          };
        }
        desktop.focusWindow(match.id);
        return { stdout: `Focused ${match.title} (${match.id}).\n` };
      }
      if (sub === 'close' && args[1]) {
        const match = desktop.windows.find(
          (w) => w.id === args[1] || w.appId === args[1],
        );
        if (!match) {
          return {
            stdout: '',
            stderr: `Window "${args[1]}" not found.\n`,
            exitCode: 1,
          };
        }
        await desktop.closeWindow(match.id);
        return { stdout: `Closed ${match.title}.\n` };
      }
      if (sub === 'arrange') {
        desktop.arrangeIcons();
        return { stdout: 'Arranged desktop icons.\n' };
      }
      if (sub === 'show-all') {
        desktop.showAllWindows();
        return { stdout: 'Showing all windows.\n' };
      }
      return {
        stdout:
          'Usage: win <ls | open <app> | focus <id|app> | close <id|app> | arrange | show-all>\n',
      };
    }

    case 'github': {
      try {
        const res = await fetch(
          'https://api.github.com/users/rcyw/repos?sort=updated&per_page=6',
          { headers: { Accept: 'application/vnd.github+json' } },
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const repos = (await res.json()) as Array<{
          name: string;
          description: string | null;
          stargazers_count: number;
          html_url: string;
        }>;
        const lines = [
          '',
          '  \x1b[1mLatest public repositories for @rcyw (fetched via host)\x1b[0m',
          '',
        ];
        for (const repo of repos) {
          const stars = `★ ${repo.stargazers_count}`.padEnd(6);
          const desc = repo.description ? ` — ${repo.description}` : '';
          lines.push(`  ${stars} ${repo.name}${desc}`);
        }
        lines.push('', '  Profile: https://github.com/rcyw', '');
        return { stdout: `${lines.join('\n')}\n` };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          stdout: '',
          stderr: `github: unable to reach api.github.com (${msg}). Visit https://github.com/rcyw\n`,
          exitCode: 1,
        };
      }
    }

    case 'reset-desktop': {
      desktopBridge.factoryReset();
      return {
        stdout:
          'Restored /home/wayne files and desktop preferences to factory defaults.\n',
      };
    }

    default:
      return null;
  }
}

export const HOST_COMMAND_NAMES = [
  'wayne',
  'cofy',
  'neofetch',
  'open',
  'wallpaper',
  'alert',
  'win',
  'github',
  'reset-desktop',
] as const;

export function createUnkernelCommands(
  getRuntime: () => KernelRuntimeSummary,
): CommandsOption {
  const entries: CommandsOption = {};
  for (const name of HOST_COMMAND_NAMES) {
    entries[name] = async (ctx: HostCommandContext) => {
      const result = await runHostCommand(
        name,
        ctx.args,
        getRuntime(),
        ctx.cwd,
      );
      if (!result) return 127;
      if (result.stdout) {
        const writer = ctx.stdout.getWriter();
        await writer.write(result.stdout);
        writer.releaseLock();
      }
      if (result.stderr) {
        const writer = ctx.stderr.getWriter();
        await writer.write(result.stderr);
        writer.releaseLock();
      }
      return result.exitCode ?? 0;
    };
  }
  return entries;
}
