import { useSyncExternalStore } from 'react';
import type { MemoryFs } from 'unkernel';
import { SEED_HOME_FILES, type SeedFileTree } from './seedFiles';

export const GUEST_HOME_ROOT = '/home/wayne';
const STORAGE_KEY = 'rcyw.homefs.v1';

export interface HomeFsEntry {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  mtimeMs: number;
}

interface StoredNode {
  isDir: boolean;
  content: string;
  mtimeMs: number;
}

interface SerializedSnapshot {
  version: 1;
  dirs: string[];
  files: Record<string, string>;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function normalizeHomePath(input: string): string {
  const parts = input.replace(/\\/g, '/').split('/');
  const resolved: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return `/${resolved.join('/')}`;
}

export function resolveHomePath(cwd: string, target: string): string {
  if (!target || target === '~') return '/';
  if (target.startsWith('~/')) {
    return normalizeHomePath(target.slice(1));
  }
  if (target.startsWith(GUEST_HOME_ROOT)) {
    const rest = target.slice(GUEST_HOME_ROOT.length);
    return normalizeHomePath(rest || '/');
  }
  if (target.startsWith('/')) {
    return normalizeHomePath(target);
  }
  const base = cwd === '/' ? '' : cwd;
  return normalizeHomePath(`${base}/${target}`);
}

export function toGuestPath(homeRelativePath: string): string {
  const norm = normalizeHomePath(homeRelativePath);
  return norm === '/' ? GUEST_HOME_ROOT : `${GUEST_HOME_ROOT}${norm}`;
}

export function parentHomePath(path: string): string {
  const norm = normalizeHomePath(path);
  if (norm === '/') return '/';
  const idx = norm.lastIndexOf('/');
  return idx <= 0 ? '/' : norm.slice(0, idx);
}

export function baseName(path: string): string {
  const norm = normalizeHomePath(path);
  if (norm === '/') return 'Wayne HD';
  const idx = norm.lastIndexOf('/');
  return norm.slice(idx + 1);
}

function populateTree(
  nodes: Map<string, StoredNode>,
  tree: SeedFileTree,
  prefix = '',
): void {
  const now = Date.now();
  for (const [name, value] of Object.entries(tree)) {
    const target = `${prefix}/${name}`;
    if (typeof value === 'string') {
      nodes.set(target, { isDir: false, content: value, mtimeMs: now });
    } else {
      nodes.set(target, { isDir: true, content: '', mtimeMs: now });
      populateTree(nodes, value, target);
    }
  }
}

function createInitialNodes(): Map<string, StoredNode> {
  const now = Date.now();
  const nodes = new Map<string, StoredNode>([
    ['/', { isDir: true, content: '', mtimeMs: now }],
  ]);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SerializedSnapshot>;
      if (
        parsed.version === 1 &&
        Array.isArray(parsed.dirs) &&
        parsed.files &&
        typeof parsed.files === 'object'
      ) {
        for (const dir of parsed.dirs) {
          const norm = normalizeHomePath(dir);
          ensureParentDirs(nodes, norm, now);
          nodes.set(norm, { isDir: true, content: '', mtimeMs: now });
        }
        for (const [filePath, content] of Object.entries(parsed.files)) {
          if (typeof content === 'string') {
            const norm = normalizeHomePath(filePath);
            ensureParentDirs(nodes, norm, now);
            nodes.set(norm, { isDir: false, content, mtimeMs: now });
          }
        }
        return nodes;
      }
    }
  } catch {
    // Fall back to clean seed files.
  }
  populateTree(nodes, SEED_HOME_FILES);
  return nodes;
}

function ensureParentDirs(
  nodes: Map<string, StoredNode>,
  path: string,
  now: number,
): void {
  const parts = normalizeHomePath(path).split('/').filter(Boolean);
  let cur = '';
  for (let i = 0; i < parts.length - 1; i += 1) {
    cur += `/${parts[i]}`;
    if (!nodes.has(cur)) {
      nodes.set(cur, { isDir: true, content: '', mtimeMs: now });
    }
  }
}

class HomeFsStore {
  private nodes: Map<string, StoredNode> = createInitialNodes();
  private boundMemFs: MemoryFs | null = null;
  private detachMemFs: (() => void) | null = null;
  private version = 0;
  private listeners = new Set<() => void>();
  private saveTimer: number | null = null;
  private lastGuestChange: { path: string; type: string; at: number } | null =
    null;

  getVersion = (): number => this.version;

  getLastGuestChange = () => this.lastGuestChange;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Create a live two-way bridged unkernel MemoryFs when the Linux kernel boots. */
  createBridgedMemoryFs(MemoryFsCtor: new () => MemoryFs): MemoryFs {
    this.detachMemFs?.();
    const mem = new MemoryFsCtor();

    // Seed MemoryFs from current browser tree.
    const sorted = [...this.nodes.entries()].sort(([a], [b]) =>
      a.localeCompare(b),
    );
    for (const [p, node] of sorted) {
      if (p === '/') continue;
      if (node.isDir) {
        mem.mkdirp(p, { mode: 0o755 });
      } else {
        mem.writeFile(p, node.content, { mode: 0o644 });
      }
    }

    const unsub = mem.onChange((change) => {
      this.syncFromMemoryFs(mem, change.path, change.type);
    });
    this.boundMemFs = mem;
    this.detachMemFs = () => {
      unsub();
      if (this.boundMemFs === mem) {
        this.boundMemFs = null;
      }
    };
    return mem;
  }

  exists(path: string): boolean {
    return this.nodes.has(normalizeHomePath(path));
  }

  isDir(path: string): boolean {
    return this.nodes.get(normalizeHomePath(path))?.isDir === true;
  }

  isFile(path: string): boolean {
    const node = this.nodes.get(normalizeHomePath(path));
    return Boolean(node && !node.isDir);
  }

  listEntries(dirPath: string, includeHidden = false): HomeFsEntry[] {
    const norm = normalizeHomePath(dirPath);
    if (!this.isDir(norm)) return [];
    const prefix = norm === '/' ? '/' : `${norm}/`;
    const entries: HomeFsEntry[] = [];

    for (const [p, node] of this.nodes.entries()) {
      if (p === norm || !p.startsWith(prefix)) continue;
      const rest = p.slice(prefix.length);
      if (!rest || rest.includes('/')) continue;
      if (!includeHidden && rest.startsWith('.')) continue;
      entries.push({
        name: rest,
        path: p,
        isDir: node.isDir,
        size: node.isDir ? 0 : encoder.encode(node.content).byteLength,
        mtimeMs: node.mtimeMs,
      });
    }

    return entries.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });
  }

  readText(path: string): string {
    const node = this.nodes.get(normalizeHomePath(path));
    if (!node || node.isDir) {
      throw new Error(`No such file: ${path}`);
    }
    return node.content;
  }

  writeText(path: string, content: string): void {
    const norm = normalizeHomePath(path);
    const now = Date.now();
    ensureParentDirs(this.nodes, norm, now);
    this.nodes.set(norm, { isDir: false, content, mtimeMs: now });
    try {
      this.boundMemFs?.writeFile(norm, content, { mode: 0o644 });
    } catch {
      // Ignore if guest detached.
    }
    this.bump();
  }

  appendText(path: string, content: string): void {
    const norm = normalizeHomePath(path);
    const existing = this.isFile(norm) ? this.readText(norm) : '';
    this.writeText(norm, existing + content);
  }

  mkdir(path: string): void {
    const norm = normalizeHomePath(path);
    if (norm === '/') return;
    const now = Date.now();
    ensureParentDirs(this.nodes, norm, now);
    this.nodes.set(norm, { isDir: true, content: '', mtimeMs: now });
    try {
      this.boundMemFs?.mkdirp(norm, { mode: 0o755 });
    } catch {
      // Ignore.
    }
    this.bump();
  }

  remove(path: string, recursive = true): void {
    const norm = normalizeHomePath(path);
    if (norm === '/') throw new Error('Cannot remove root directory.');
    const node = this.nodes.get(norm);
    if (!node) throw new Error(`No such file or directory: ${path}`);
    if (node.isDir) {
      const prefix = `${norm}/`;
      const children = [...this.nodes.keys()].filter((k) =>
        k.startsWith(prefix),
      );
      if (children.length > 0 && !recursive) {
        throw new Error('Directory not empty (pass -r).');
      }
      for (const child of children) {
        this.nodes.delete(child);
      }
    }
    this.nodes.delete(norm);
    try {
      this.boundMemFs?.rm(norm, { recursive, force: true });
    } catch {
      // Ignore.
    }
    this.bump();
  }

  move(from: string, to: string): void {
    const normFrom = normalizeHomePath(from);
    const normTo = normalizeHomePath(to);
    if (normFrom === '/' || normTo === '/') {
      throw new Error('Cannot move root directory.');
    }
    const source = this.nodes.get(normFrom);
    if (!source) throw new Error(`No such file or directory: ${from}`);

    const now = Date.now();
    ensureParentDirs(this.nodes, normTo, now);

    const updates: Array<[string, StoredNode]> = [];
    const prefix = `${normFrom}/`;
    for (const [k, v] of [...this.nodes.entries()]) {
      if (k === normFrom) {
        updates.push([normTo, { ...v, mtimeMs: now }]);
        this.nodes.delete(k);
      } else if (source.isDir && k.startsWith(prefix)) {
        updates.push([`${normTo}/${k.slice(prefix.length)}`, v]);
        this.nodes.delete(k);
      }
    }
    for (const [k, v] of updates) {
      this.nodes.set(k, v);
    }
    try {
      this.boundMemFs?.move(normFrom, normTo);
    } catch {
      // Ignore.
    }
    this.bump();
  }

  countSummary(): { files: number; dirs: number; bytes: number } {
    let files = 0;
    let dirs = 0;
    let bytes = 0;
    for (const [p, node] of this.nodes.entries()) {
      if (p === '/') continue;
      if (node.isDir) {
        dirs += 1;
      } else {
        files += 1;
        bytes += encoder.encode(node.content).byteLength;
      }
    }
    return { files, dirs, bytes };
  }

  reset(): void {
    const now = Date.now();
    const next = new Map<string, StoredNode>([
      ['/', { isDir: true, content: '', mtimeMs: now }],
    ]);
    populateTree(next, SEED_HOME_FILES);
    this.nodes = next;

    if (this.boundMemFs) {
      try {
        for (const name of [...this.boundMemFs.list('/')]) {
          this.boundMemFs.rm(`/${name}`, { recursive: true, force: true });
        }
        for (const [p, node] of next.entries()) {
          if (p === '/') continue;
          if (node.isDir) {
            this.boundMemFs.mkdirp(p, { mode: 0o755 });
          } else {
            this.boundMemFs.writeFile(p, node.content, { mode: 0o644 });
          }
        }
      } catch {
        // Ignore.
      }
    }

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore.
    }
    this.lastGuestChange = null;
    this.bump(false);
  }

  private syncFromMemoryFs(
    mem: MemoryFs,
    changedPath: string,
    type: string,
  ): void {
    const now = Date.now();
    const rebuilt = new Map<string, StoredNode>([
      ['/', { isDir: true, content: '', mtimeMs: now }],
    ]);
    const walk = (dir: string) => {
      for (const name of mem.list(dir)) {
        const full = dir === '/' ? `/${name}` : `${dir}/${name}`;
        const st = mem.stat(full);
        if (!st) continue;
        if (st.type === 'dir') {
          rebuilt.set(full, {
            isDir: true,
            content: '',
            mtimeMs: st.mtimeMs ?? now,
          });
          walk(full);
        } else if (st.type === 'file') {
          const size = st.size ?? 0;
          if (size <= 512 * 1024) {
            try {
              const content = decoder.decode(mem.readFile(full));
              rebuilt.set(full, {
                isDir: false,
                content,
                mtimeMs: st.mtimeMs ?? now,
              });
            } catch {
              // Skip unreadable entry.
            }
          }
        }
      }
    };
    walk('/');
    this.nodes = rebuilt;
    this.lastGuestChange = {
      path: normalizeHomePath(changedPath),
      type,
      at: now,
    };
    this.bump();
  }

  private bump(persist = true): void {
    this.version += 1;
    for (const listener of this.listeners) listener();
    if (persist) this.schedulePersist();
  }

  private schedulePersist(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      this.persistNow();
    }, 250);
  }

  private persistNow(): void {
    const dirs: string[] = [];
    const files: Record<string, string> = {};
    let totalBytes = 0;
    const MAX_PERSIST_BYTES = 1024 * 1024;

    for (const [p, node] of this.nodes.entries()) {
      if (p === '/') continue;
      if (node.isDir) {
        dirs.push(p);
      } else {
        const size = encoder.encode(node.content).byteLength;
        if (size > 128 * 1024 || totalBytes + size > MAX_PERSIST_BYTES) {
          continue;
        }
        files[p] = node.content;
        totalBytes += size;
      }
    }

    const snapshot: SerializedSnapshot = {
      version: 1,
      dirs,
      files,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota errors.
    }
  }
}

export const homeFs = new HomeFsStore();

export function useHomeFsVersion(): number {
  return useSyncExternalStore(
    homeFs.subscribe,
    homeFs.getVersion,
    homeFs.getVersion,
  );
}
