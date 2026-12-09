import { Button, PixelIcon, Progress, StatusBar } from '../platinum';
import type { AppWindowProps } from '../platinum';
import { homeFs, useHomeFsVersion } from '../fs/homeFs';
import { kernelManager, useKernelState } from '../kernel/kernelManager';
import './about.css';

function formatUptime(ms: number): string {
  const secs = Math.floor(ms / 1000);
  const mins = Math.floor(secs / 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs % 60}s`;
}

export function AboutApp({ desktop }: AppWindowProps) {
  useHomeFsVersion();
  const kernel = useKernelState();
  const fsSummary = homeFs.countSummary();

  const stats = kernel.stats;
  const memoryBarPct =
    kernel.status === 'running'
      ? Math.min(
          95,
          Math.max(18, Math.round(((stats?.jit.live ?? 24) / 256) * 70 + 18)),
        )
      : kernel.status === 'booting'
        ? kernel.progressPct
        : 6;

  async function showLicenses() {
    await desktop.dialog({
      title: 'Open-Source Credits',
      message: (
        <div>
          <p style={{ marginTop: 0 }}>
            <strong>Platinum 9 UI</strong>: inspired by Platinum9. Fonts:
            Chicago Kare (MIT) and Inter (OFL 1.1).
          </p>
          <p style={{ marginBottom: 0 }}>
            <strong>unkernel</strong>: JavaScript SDK (MIT), Linux 7.x Wasm
            kernel &amp; base system (GPL-2.0-only), Alpine Linux 3.24 EROFS.
            Terminal powered by xterm.js (MIT).
          </p>
        </div>
      ),
      buttons: [{ label: 'OK', value: 'ok', default: true }],
    });
  }

  return (
    <div className="about-app-wrap">
      <div className="about-scroll">
        <div className="about-hero">
          <PixelIcon name="wayne-cat" size={64} />
          <div>
            <h1>Wayne’s Computer</h1>
            <p>Mac OS 9 Platinum outside · Real Linux 7.x Wasm inside</p>
          </div>
        </div>

        <div className="memory-meter">
          <div className="memory-meter-head">
            <strong>
              {kernel.status === 'running'
                ? `Linux Guest Memory (${kernel.memoryMiB ?? 0} MiB allocated)`
                : kernel.status === 'booting'
                  ? kernel.progressLabel
                  : 'Linux Kernel Sleeping'}
            </strong>
            <span>
              {kernel.status === 'running' && stats
                ? `${stats.jit.compiled} JIT blocks`
                : kernel.status === 'booting'
                  ? `${kernel.progressPct}%`
                  : 'Idle'}
            </span>
          </div>
          <Progress value={memoryBarPct} label="Activity" />
        </div>

        <dl className="info-list">
          <dt>Owner</dt>
          <dd>Wayne (@rcyw) · me.rcyw.fun</dd>
          <dt>Desktop UI</dt>
          <dd>Platinum 9 Web (React 19 · Chicago Kare + Inter)</dd>
          <dt>Linux Kernel</dt>
          <dd>
            {kernel.status === 'running'
              ? `${kernel.kernelVersion} (${kernel.distroName})`
              : kernel.status === 'unsupported'
                ? 'Unavailable (browser lacks Wasm JSPI · Lite Shell active)'
                : 'Linux 7.x Wasm (boots on demand)'}
          </dd>
          <dt>Runtime Stats</dt>
          <dd>
            {stats
              ? `Uptime ${formatUptime(stats.uptimeMs)} · ${stats.cpus} CPU${kernel.crossOriginIsolated ? ' · isolated' : ''} · ${stats.switches.toLocaleString()} switches · boot ${kernel.bootMs ?? 0} ms`
              : kernel.crossOriginIsolated
                ? 'Cross-origin isolated (SharedArrayBuffer ready) · click Boot Linux'
                : 'Open Terminal or click Boot Linux to inspect live counters'}
          </dd>
          <dt>Storage</dt>
          <dd>
            /home/wayne ({fsSummary.files} files, {fsSummary.dirs} dirs · 9p) ·{' '}
            {kernel.persistentDiskNote}
          </dd>
          <dt>Network</dt>
          <dd>
            {kernel.wispUrl
              ? `Wisp (${kernel.wispUrl}) + fetchRoutes`
              : 'fetchRoutes (api.github.com, me.rcyw.fun) · ?wisp= ready'}
          </dd>
        </dl>

        <div className="app-actions">
          {kernel.status === 'running' ? (
            <>
              <Button onClick={() => void kernelManager.reboot()}>
                Reboot Linux
              </Button>
              <Button onClick={() => void kernelManager.shutdown()}>
                Shut Down Kernel
              </Button>
            </>
          ) : (
            <Button
              primary
              disabled={
                kernel.status === 'booting' || kernel.status === 'unsupported'
              }
              onClick={() => void kernelManager.boot()}
            >
              {kernel.status === 'booting' ? 'Booting…' : 'Boot Alpine Linux'}
            </Button>
          )}
          <Button onClick={() => desktop.openApp('terminal')}>
            Open Terminal
          </Button>
          <Button onClick={() => void showLicenses()}>Credits</Button>
        </div>

        <p className="fine-print">
          100% static on GitHub Pages. No backend servers — Linux runs locally
          inside your browser via WebAssembly.
        </p>
      </div>
      <StatusBar>
        <span>Status: {kernel.status}</span>
      </StatusBar>
    </div>
  );
}
