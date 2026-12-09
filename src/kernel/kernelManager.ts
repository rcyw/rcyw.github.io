import { useSyncExternalStore } from 'react';
import type {
  BlockDevice,
  BootProgress,
  FetchRoute,
  InstanceStats,
  KernelInstance,
  Pty,
  SupportReport,
} from 'unkernel';
import { GUEST_HOME_ROOT, homeFs } from '../fs/homeFs';
import {
  createUnkernelCommands,
  type KernelRuntimeSummary,
} from './hostCommands';

export type KernelStatus =
  'checking' | 'idle' | 'booting' | 'running' | 'unsupported' | 'error';

export interface KernelState {
  status: KernelStatus;
  mobile: boolean;
  support: SupportReport | null;
  progressLabel: string;
  progressPct: number;
  distroName: string;
  kernelVersion: string;
  memoryMiB: number | null;
  bootMs: number | null;
  error: string | null;
  wispUrl: string | null;
  persistentDisk: boolean;
  persistentDiskNote: string;
  crossOriginIsolated: boolean;
  stats: InstanceStats | null;
  bootLogs: string[];
}

const ALPINE_DISTRO_URL = '/distros/alpine.erofs';
const DATA_DISK_NAME = 'wayne-alpine-data';
const DATA_DISK_VERSION = 'v1';
const MAX_BOOT_LOGS = 40;

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const coarseNarrow =
    window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth < 800;
  return mobileUa || coarseNarrow;
}

function readWispParam(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const wisp = params.get('wisp')?.trim();
    if (wisp && (wisp.startsWith('wss://') || wisp.startsWith('ws://'))) {
      return wisp;
    }
  } catch {
    // Ignore.
  }
  return null;
}

let unkernelModulePromise: Promise<typeof import('unkernel')> | null = null;
function loadUnkernel(): Promise<typeof import('unkernel')> {
  if (!unkernelModulePromise) {
    unkernelModulePromise = import('unkernel');
  }
  return unkernelModulePromise;
}

class KernelManager {
  private vm: KernelInstance | null = null;
  private bootPromise: Promise<KernelInstance | null> | null = null;
  private statsTimer: number | null = null;
  private listeners = new Set<() => void>();
  private state: KernelState = {
    status: 'idle',
    mobile: detectMobileViewport(),
    support: null,
    progressLabel: 'Alpine Linux 3.24 ready — boots on demand',
    progressPct: 0,
    distroName: 'Alpine Linux 3.24',
    kernelVersion: 'Linux 7.x (Wasm)',
    memoryMiB: null,
    bootMs: null,
    error: null,
    wispUrl: readWispParam(),
    persistentDisk: false,
    persistentDiskNote: 'IndexedDB overlay (mounts on boot)',
    crossOriginIsolated: Boolean(globalThis.crossOriginIsolated),
    stats: null,
    bootLogs: [],
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          void this.syncDisk();
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        void this.syncDisk();
      });
    }
  }

  getSnapshot = (): KernelState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getRuntimeSummary = (): KernelRuntimeSummary => {
    if (this.state.status === 'running' && this.vm) {
      const s = this.state.stats;
      return {
        mode: 'alpine',
        kernelLabel: `${this.state.kernelVersion} · unkernel`,
        memoryMiB: this.state.memoryMiB ?? undefined,
        uptimeMs: s?.uptimeMs,
        jitCompiled: s?.jit.compiled,
        cpus: s?.cpus,
        wisp: this.state.wispUrl,
        persistentDisk: this.state.persistentDisk,
        crossOriginIsolated: this.state.crossOriginIsolated,
      };
    }
    return {
      mode: 'lite',
      kernelLabel:
        this.state.status === 'unsupported'
          ? 'Lite Shell (browser lacks Wasm JSPI)'
          : 'Linux 7.x Wasm (sleeping — type `boot` to wake)',
      wisp: this.state.wispUrl,
      persistentDisk: this.state.persistentDisk,
      crossOriginIsolated: this.state.crossOriginIsolated,
    };
  };

  async detectSupport(): Promise<SupportReport> {
    if (this.state.support) return this.state.support;
    try {
      const sdk = await loadUnkernel();
      const report = await sdk.checkSupport();
      this.patch({
        support: report,
        mobile: this.state.mobile || sdk.isMobile(),
        status: report.ok ? 'idle' : 'unsupported',
        progressLabel: report.ok
          ? 'Ready to boot Alpine Linux 3.24'
          : `JSPI unavailable: ${report.problems[0] ?? 'unsupported browser'}`,
      });
      return report;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      const fallback: SupportReport = {
        ok: false,
        wasm: false,
        bigint: false,
        jspi: false,
        memory64: false,
        problems: [msg],
      };
      this.patch({
        support: fallback,
        status: 'unsupported',
        progressLabel: msg,
      });
      return fallback;
    }
  }

  async boot(): Promise<KernelInstance | null> {
    if (this.vm && this.state.status === 'running') {
      return this.vm;
    }
    if (this.bootPromise) {
      return this.bootPromise;
    }

    this.bootPromise = this.doBoot();
    try {
      return await this.bootPromise;
    } finally {
      this.bootPromise = null;
    }
  }

  async reboot(): Promise<KernelInstance | null> {
    await this.shutdown();
    return this.boot();
  }

  async syncDisk(): Promise<void> {
    if (!this.vm || this.state.status !== 'running') return;
    try {
      await this.vm.sync();
    } catch {
      // Ignore sync errors during teardown.
    }
  }

  async resetPersistentDisk(): Promise<void> {
    await this.shutdown();
    try {
      const sdk = await loadUnkernel();
      await sdk.resetDataDisk({
        name: DATA_DISK_NAME,
        version: DATA_DISK_VERSION,
        backend: 'idb',
      });
      this.appendLog('[host] Cleared persistent IndexedDB overlay disk');
      this.patch({
        persistentDisk: false,
        persistentDiskNote: 'IndexedDB overlay reset (re-seeds on boot)',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.appendLog(`[host] Failed to reset data disk: ${msg}`);
    }
  }

  async shutdown(): Promise<void> {
    this.stopStatsPolling();
    const active = this.vm;
    this.vm = null;
    if (active) {
      try {
        await active.sync();
      } catch {
        // Ignore sync errors before shutdown.
      }
      try {
        await active.stop({ code: 0, reason: 'user shutdown' });
      } catch {
        // Ignore stop errors.
      }
    }
    if (this.state.support?.ok) {
      this.patch({
        status: 'idle',
        stats: null,
        memoryMiB: null,
        progressLabel: 'Kernel stopped. Ready to boot.',
        progressPct: 0,
      });
    }
  }

  async spawnShell(cols: number, rows: number): Promise<Pty> {
    const vm = await this.boot();
    if (!vm) {
      throw new Error(
        this.state.error ?? 'Linux kernel is not available in this browser.',
      );
    }
    return vm.spawn('/bin/sh', ['-l'], {
      cols,
      rows,
      cwd: GUEST_HOME_ROOT,
      env: {
        TERM: 'xterm-256color',
        HOME: GUEST_HOME_ROOT,
        USER: 'wayne',
        LOGNAME: 'wayne',
        PS1: '\\[\\033[1;36m\\]wayne@platinum9\\[\\033[0m\\]:\\[\\033[1;34m\\]\\w\\[\\033[0m\\]\\$ ',
      },
    });
  }

  private async loadAlpineBlockDevice(): Promise<BlockDevice | null> {
    try {
      const res = await fetch(ALPINE_DISTRO_URL);
      if (!res.ok) return null;
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength < 65536) return null;
      return {
        size: bytes.byteLength,
        blockSize: 4096,
        readOnly: true,
        read(off: number, views: Uint8Array[]) {
          let pos = off;
          for (const view of views) {
            view.set(bytes.subarray(pos, pos + view.byteLength));
            pos += view.byteLength;
          }
        },
        write() {
          throw new Error('Alpine rootfs is read-only');
        },
      };
    } catch {
      return null;
    }
  }

  private async doBoot(): Promise<KernelInstance | null> {
    const support = await this.detectSupport();
    if (!support.ok) {
      this.patch({
        status: 'unsupported',
        error: support.problems.join('; ') || 'WebAssembly JSPI is required.',
      });
      return null;
    }

    const sdk = await loadUnkernel();
    const startedAt = performance.now();
    this.patch({
      status: 'booting',
      error: null,
      progressLabel: 'Downloading Alpine Linux 3.24 image…',
      progressPct: 10,
      bootLogs: ['[host] Initializing unkernel Linux 7.x WebAssembly VM...'],
    });

    const alpineDisk = await this.loadAlpineBlockDevice();
    let distroName = alpineDisk ? 'Alpine Linux 3.24' : 'BusyBox Base Linux';
    this.appendLog(
      alpineDisk
        ? `[host] Loaded ${ALPINE_DISTRO_URL} (${(alpineDisk.size / (1024 * 1024)).toFixed(2)} MiB in RAM)`
        : '[host] Alpine image unavailable, booting bundled BusyBox base shell',
    );

    const wispUrl = this.state.wispUrl;
    const routes: Record<string, FetchRoute> = {
      'api.github.com': 'https://api.github.com',
      'me.rcyw.fun': window.location.origin,
    };
    const net = sdk.fetchRoutes(
      wispUrl ? sdk.wispBackend(wispUrl) : undefined,
      routes,
    );
    this.appendLog(
      wispUrl
        ? `[host] Networking enabled: Wisp (${wispUrl}) + fetchRoutes (api.github.com, me.rcyw.fun)`
        : '[host] Networking enabled: fetchRoutes (api.github.com, me.rcyw.fun)',
    );

    const hasIndexedDb = typeof indexedDB !== 'undefined';

    try {
      const bridgedFs = homeFs.createBridgedMemoryFs(sdk.MemoryFs);
      const vm = await sdk.createKernel({
        distro: alpineDisk ?? undefined,
        disks: hasIndexedDb
          ? [
              {
                kind: 'data',
                template: 'bundled',
                name: DATA_DISK_NAME,
                version: DATA_DISK_VERSION,
                backend: 'idb',
                optional: true,
              },
            ]
          : undefined,
        net,
        mounts: {
          [GUEST_HOME_ROOT]: bridgedFs,
        },
        commands: createUnkernelCommands(this.getRuntimeSummary),
        onProgress: (p) => this.handleProgress(p),
        log: (msg) => this.appendLog(`[unkernel] ${msg}`),
      });

      this.vm = vm;
      const bootMs = Math.round(performance.now() - startedAt);
      const skippedData = vm.skippedDisks.length > 0;
      const persistentDisk = hasIndexedDb && !skippedData;
      const persistentDiskNote = persistentDisk
        ? 'IndexedDB ext4 overlay (/data persisted across reloads)'
        : skippedData
          ? `RAM-only overlay (${vm.skippedDisks[0]?.reason ?? 'another tab owns disk'})`
          : 'RAM-only overlay (IndexedDB unavailable)';
      this.appendLog(`[host] Data disk: ${persistentDiskNote}`);

      let kernelVersion = 'Linux 7.x (Wasm)';
      try {
        const res = await vm.exec('uname', ['-sr']);
        if (res.exitCode === 0 && res.stdout.trim()) {
          kernelVersion = res.stdout.trim();
        }
        const rel = await vm.exec('cat', ['/etc/alpine-release']);
        if (rel.exitCode === 0 && rel.stdout.trim()) {
          distroName = `Alpine Linux ${rel.stdout.trim()}`;
        } else if (alpineDisk) {
          distroName = 'BusyBox Base Linux';
        }
      } catch {
        // Keep default labels.
      }

      this.appendLog(
        `[host] Booted ${distroName} (${kernelVersion}) in ${bootMs} ms`,
      );
      this.appendLog(
        `[host] Mounted browser MemoryFs at ${GUEST_HOME_ROOT} and registered host commands in /run/kw/bin`,
      );

      this.patch({
        status: 'running',
        distroName,
        kernelVersion,
        memoryMiB: vm.memoryMiB,
        bootMs,
        persistentDisk,
        persistentDiskNote,
        crossOriginIsolated: Boolean(globalThis.crossOriginIsolated),
        progressLabel: `${distroName} running`,
        progressPct: 100,
        stats: vm.stats(),
      });

      this.startStatsPolling();

      void vm.exited.then((exit) => {
        if (this.vm !== vm) return;
        this.vm = null;
        this.stopStatsPolling();
        this.appendLog(
          `[host] Kernel exited (${exit.kind}, code ${exit.code}${exit.reason ? `: ${exit.reason}` : ''})`,
        );
        this.patch({
          status: 'idle',
          stats: null,
          progressLabel: 'Kernel halted. Click Boot to start again.',
          progressPct: 0,
        });
      });

      return vm;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.appendLog(`[error] Boot failed: ${msg}`);
      this.patch({
        status: 'error',
        error: msg,
        progressLabel: 'Boot failed — Lite Shell remains available.',
        progressPct: 0,
      });
      return null;
    }
  }

  private handleProgress(p: BootProgress): void {
    switch (p.stage) {
      case 'download': {
        const pct =
          p.total > 0
            ? Math.min(55, 12 + Math.round((p.loaded / p.total) * 43))
            : 30;
        const mb = (p.loaded / (1024 * 1024)).toFixed(1);
        const totalMb =
          p.total > 0 ? ` / ${(p.total / (1024 * 1024)).toFixed(1)} MB` : '';
        this.patch({
          progressLabel: `Downloading kernel (${mb}${totalMb})…`,
          progressPct: pct,
        });
        break;
      }
      case 'compile':
        this.patch({
          progressLabel: 'Compiling unkernel.wasm…',
          progressPct: 62,
        });
        break;
      case 'compiled':
        this.appendLog(`[host] Compiled wasm kernel in ${Math.round(p.ms)} ms`);
        this.patch({
          progressLabel: 'Allocating guest memory…',
          progressPct: 72,
        });
        break;
      case 'memory':
        this.patch({
          progressLabel: 'Allocating guest RAM…',
          progressPct: 78,
        });
        break;
      case 'instantiate':
        this.patch({
          progressLabel: 'Instantiating Linux kernel…',
          progressPct: 86,
        });
        break;
      case 'start':
        this.appendLog(`[linux] cmdline: ${p.cmdline}`);
        this.patch({
          progressLabel: 'Booting Linux & mounting /home/wayne…',
          progressPct: 94,
        });
        break;
      default:
        break;
    }
  }

  private startStatsPolling(): void {
    this.stopStatsPolling();
    this.statsTimer = window.setInterval(() => {
      if (!this.vm || this.state.status !== 'running') return;
      try {
        this.patch({ stats: this.vm.stats() });
      } catch {
        // Ignore transient read errors while stopping.
      }
    }, 1500);
  }

  private stopStatsPolling(): void {
    if (this.statsTimer !== null) {
      window.clearInterval(this.statsTimer);
      this.statsTimer = null;
    }
  }

  private appendLog(line: string): void {
    const next = [...this.state.bootLogs, line].slice(-MAX_BOOT_LOGS);
    this.patch({ bootLogs: next });
  }

  private patch(update: Partial<KernelState>): void {
    this.state = { ...this.state, ...update };
    for (const listener of this.listeners) listener();
  }
}

export const kernelManager = new KernelManager();

export function useKernelState(): KernelState {
  return useSyncExternalStore(
    kernelManager.subscribe,
    kernelManager.getSnapshot,
    kernelManager.getSnapshot,
  );
}
