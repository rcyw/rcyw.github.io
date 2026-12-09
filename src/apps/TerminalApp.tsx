import { useEffect, useRef, useState } from 'react';
import '@xterm/xterm/css/xterm.css';
import './terminal.css';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import type { Pty } from 'unkernel';
import { Button, Progress, StatusBar } from '../platinum';
import type { AppWindowProps } from '../platinum';
import { kernelManager, useKernelState } from '../kernel/kernelManager';
import { LiteShellSession } from '../kernel/liteShell';

type SessionMode = 'pending' | 'alpine' | 'lite';

const QUICK_COMMANDS = [
  'neofetch',
  'wayne',
  'wallpaper bondi',
  'alert "Hello OS 9!"',
];

export function TerminalApp({ desktop, window: win }: AppWindowProps) {
  const kernel = useKernelState();
  const hostRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const ptyRef = useRef<Pty | null>(null);
  const liteRef = useRef<LiteShellSession | null>(null);
  const decoderRef = useRef(new TextDecoder());
  const [mode, setMode] = useState<SessionMode>('pending');
  const [notice, setNotice] = useState<string | null>(null);
  const [bootRequested, setBootRequested] = useState(0);

  useEffect(() => {
    const label =
      mode === 'alpine'
        ? 'Terminal — Alpine Linux'
        : mode === 'lite'
          ? 'Terminal — Lite Shell'
          : 'Terminal';
    if (win.title !== label) {
      desktop.setTitle(win.id, label);
    }
  }, [desktop, mode, win.id, win.title]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 12,
      lineHeight: 1.35,
      fontFamily: "Monaco, Menlo, 'Courier New', monospace",
      theme: {
        background: '#141819',
        foreground: '#e5efe7',
        cursor: '#98f5b1',
        selectionBackground: '#333399',
        black: '#1d2224',
        red: '#f07178',
        green: '#98f5b1',
        yellow: '#ffcb6b',
        blue: '#82aaff',
        magenta: '#c792ea',
        cyan: '#89ddff',
        white: '#e5efe7',
      },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(container);
    fit.fit();
    term.focus();

    termRef.current = term;
    fitRef.current = fit;

    const ro = new ResizeObserver(() => {
      try {
        fit.fit();
        if (ptyRef.current) {
          ptyRef.current.resize(term.cols, term.rows);
        }
      } catch {
        // Ignore resize race while hidden/shaded.
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      liteRef.current?.dispose();
      liteRef.current = null;
      const pty = ptyRef.current;
      ptyRef.current = null;
      if (pty) {
        void pty.close().catch(() => {});
      }
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const cleanupSessions = async () => {
      liteRef.current?.dispose();
      liteRef.current = null;
      const prevPty = ptyRef.current;
      ptyRef.current = null;
      if (prevPty) {
        await prevPty.close().catch(() => {});
      }
    };

    const startLite = (reason?: string) => {
      const term = termRef.current;
      if (!term || cancelled) return;
      term.reset();
      setMode('lite');
      setNotice(reason ?? null);
      liteRef.current = new LiteShellSession({
        term,
        reason,
        onBootRequested: () => setBootRequested((n) => n + 1),
      });
    };

    const startAlpine = async () => {
      const term = termRef.current;
      if (!term || cancelled) return;

      const support = await kernelManager.detectSupport();
      if (cancelled) return;

      if (!support.ok) {
        startLite(
          'Browser does not support WebAssembly JSPI (Chrome/Edge 137+, Firefox 153+, Safari 27+). Running built-in Lite Shell — /home/wayne and desktop commands still work!',
        );
        return;
      }

      // On mobile, start immediately in Lite Shell unless the user tapped Boot Alpine.
      if (kernelManager.getSnapshot().mobile && bootRequested === 0) {
        startLite(
          'Lite Shell (battery saver) · Tap Boot Alpine for Linux 7.x.',
        );
        return;
      }

      setNotice(null);
      setMode('pending');
      term.reset();
      term.writeln(
        '\x1b[1;36mBooting real Linux 7.x WebAssembly kernel…\x1b[0m',
      );

      try {
        const pty = await kernelManager.spawnShell(term.cols, term.rows);
        if (cancelled) {
          void pty.close().catch(() => {});
          return;
        }
        ptyRef.current = pty;
        setMode('alpine');
        term.reset();
        term.writeln(
          '\x1b[1;36mWayne’s Computer — Alpine Linux 3.24 on Linux 7.x Wasm\x1b[0m',
        );
        term.writeln(
          '\x1b[2m/home/wayne synced with Finder · Try: neofetch, wayne, wallpaper bondi, alert "hi"\x1b[0m\r\n',
        );

        const inputSub = term.onData((data) => {
          void pty.write(data).catch(() => {});
        });

        const reader = pty.output.getReader();
        void (async () => {
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done || cancelled) break;
              if (value) {
                term.write(decoderRef.current.decode(value, { stream: true }));
              }
            }
          } catch {
            // Stream closed.
          } finally {
            inputSub.dispose();
            reader.releaseLock();
            if (!cancelled && ptyRef.current === pty) {
              ptyRef.current = null;
              term.writeln(
                '\r\n\x1b[33m[Shell exited. Click "Boot Alpine" or "Lite Shell" above to start a new session.]\x1b[0m',
              );
            }
          }
        })();
      } catch (error) {
        if (cancelled) return;
        const msg = error instanceof Error ? error.message : String(error);
        startLite(`Alpine boot failed (${msg}). Switched to Lite Shell.`);
      }
    };

    void (async () => {
      await cleanupSessions();
      if (!cancelled) {
        await startAlpine();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bootRequested]);

  function sendQuickCommand(cmd: string) {
    termRef.current?.focus();
    if (mode === 'alpine' && ptyRef.current) {
      void ptyRef.current.write(`${cmd}\n`);
    } else if (mode === 'lite' && liteRef.current) {
      liteRef.current.runCommandLine(cmd);
    }
  }

  function switchToLite() {
    const term = termRef.current;
    if (!term) return;
    const prevPty = ptyRef.current;
    ptyRef.current = null;
    if (prevPty) {
      void prevPty.close().catch(() => {});
    }
    liteRef.current?.dispose();
    term.reset();
    setMode('lite');
    setNotice('Switched to Lite Shell · Click Boot Alpine anytime.');
    liteRef.current = new LiteShellSession({
      term,
      onBootRequested: () => setBootRequested((n) => n + 1),
    });
  }

  async function handleReboot() {
    setNotice(null);
    setMode('pending');
    const prevPty = ptyRef.current;
    ptyRef.current = null;
    if (prevPty) {
      await prevPty.close().catch(() => {});
    }
    termRef.current?.reset();
    termRef.current?.writeln('\x1b[1;36mRebooting Alpine Linux…\x1b[0m');
    await kernelManager.reboot();
    setBootRequested((n) => n + 1);
  }

  return (
    <div className="terminal-app">
      <div className="app-toolbar">
        {mode !== 'alpine' ? (
          <Button
            disabled={
              kernel.status === 'booting' || kernel.status === 'unsupported'
            }
            onClick={() => setBootRequested((n) => n + 1)}
          >
            {kernel.status === 'booting' ? 'Booting…' : 'Boot Alpine'}
          </Button>
        ) : (
          <>
            <Button onClick={() => void handleReboot()}>Reboot</Button>
            <Button onClick={switchToLite}>Lite Shell</Button>
          </>
        )}
        <Button onClick={() => termRef.current?.clear()}>Clear</Button>
        <span className="toolbar-divider" aria-hidden="true" />
        <div className="terminal-quick-cmds">
          <span className="terminal-try-label">Try:</span>
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              className="quick-cmd-chip"
              title={`Run: ${cmd}`}
              disabled={mode === 'pending'}
              onClick={() => sendQuickCommand(cmd)}
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      {kernel.status === 'booting' && (
        <div className="terminal-boot-panel" role="status">
          <div className="terminal-boot-row">
            <strong>{kernel.progressLabel}</strong>
            <span>{kernel.progressPct}%</span>
          </div>
          <Progress value={kernel.progressPct} label={kernel.progressLabel} />
          {kernel.bootLogs.length > 0 && (
            <pre className="terminal-boot-log">
              {kernel.bootLogs.slice(-4).join('\n')}
            </pre>
          )}
        </div>
      )}

      {notice && (
        <div className="terminal-notice" role="status">
          <span className="terminal-notice-text">{notice}</span>
          <button
            type="button"
            className="terminal-notice-close"
            aria-label="Dismiss notice"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}

      <div className="terminal-screen" onClick={() => termRef.current?.focus()}>
        <div className="terminal-emulator" ref={hostRef} />
      </div>

      <StatusBar>
        <span className="terminal-status-pill">
          <span
            className={`terminal-dot ${mode === 'alpine' ? 'alpine' : kernel.status === 'booting' ? 'booting' : 'lite'}`}
            aria-hidden="true"
          />
          <span>
            {mode === 'alpine'
              ? `${kernel.distroName} · ${kernel.kernelVersion}`
              : mode === 'lite'
                ? 'Lite Shell · /home/wayne synced'
                : kernel.progressLabel}
          </span>
        </span>
        <span>
          {kernel.wispUrl
            ? `Wisp: ${kernel.wispUrl}`
            : mode === 'alpine'
              ? `${kernel.persistentDisk ? 'IDB disk · ' : ''}fetchRoutes (?wisp= optional)`
              : 'Offline sandbox (?wisp= optional)'}
        </span>
      </StatusBar>
    </div>
  );
}
