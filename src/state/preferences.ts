import { useSyncExternalStore } from 'react';
import type { DesktopLayout, DesktopProps } from '../platinum';

export type WallpaperId = NonNullable<DesktopProps['wallpaper']>;

export const WALLPAPERS: readonly {
  id: WallpaperId;
  label: string;
  description: string;
}[] = [
  { id: 'twilight', label: 'Twilight', description: 'The lighthouse at dusk' },
  {
    id: 'lavender',
    label: 'Lavender',
    description: 'Classic Platinum 9 weave',
  },
  { id: 'grid', label: 'Graph Paper', description: 'Technical drafting grid' },
  { id: 'solid', label: 'Solid Lilac', description: 'Calm Mac OS 9 backdrop' },
  { id: 'bondi', label: 'Bondi Blue', description: '1998 iMac nostalgia' },
  { id: 'graphite', label: 'Graphite', description: 'Quiet monochrome weave' },
];

export interface DesktopPreferences {
  wallpaper: WallpaperId;
  animateTwilight: boolean;
  iconSnap: boolean;
  controlStrip: boolean;
}

// The early wallpaper preload in index.html also reads this key.
const PREFS_KEY = 'rcyw.platinum.prefs.v1';
const LAYOUT_KEY = 'rcyw.platinum.layout.v1';

export const DEFAULT_PREFERENCES: DesktopPreferences = {
  wallpaper: 'twilight',
  animateTwilight: true,
  iconSnap: true,
  controlStrip: true,
};

function isWallpaperId(value: unknown): value is WallpaperId {
  return WALLPAPERS.some((item) => item.id === value);
}

function loadPreferences(): DesktopPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<DesktopPreferences>;
    return {
      wallpaper: isWallpaperId(parsed.wallpaper)
        ? parsed.wallpaper
        : DEFAULT_PREFERENCES.wallpaper,
      animateTwilight:
        typeof parsed.animateTwilight === 'boolean'
          ? parsed.animateTwilight
          : DEFAULT_PREFERENCES.animateTwilight,
      iconSnap:
        typeof parsed.iconSnap === 'boolean'
          ? parsed.iconSnap
          : DEFAULT_PREFERENCES.iconSnap,
      controlStrip:
        typeof parsed.controlStrip === 'boolean'
          ? parsed.controlStrip
          : DEFAULT_PREFERENCES.controlStrip,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function loadSavedLayout(): DesktopLayout | undefined {
  try {
    const raw = window.localStorage.getItem(LAYOUT_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as DesktopLayout;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.windows)) {
      // The previous release persisted its initial frame even without a drag.
      for (const win of parsed.windows) {
        if (
          win?.appId === 'welcome' &&
          win.cascade === undefined &&
          win.x === 64 &&
          win.y === 56 &&
          win.width === 520 &&
          win.height === 470
        )
          win.cascade = 0;
      }
      return parsed;
    }
  } catch {
    // Ignore malformed saved layout.
  }
  return undefined;
}

export function saveLayout(layout: DesktopLayout): void {
  try {
    // The letter only opens from the engraving, even after a reload.
    const windows = layout.windows.filter((win) => win.appId !== 'letter');
    const activeWindowId =
      layout.activeWindowId &&
      !windows.some((win) => win.id === layout.activeWindowId)
        ? (windows.at(-1)?.id ?? null)
        : layout.activeWindowId;
    window.localStorage.setItem(
      LAYOUT_KEY,
      JSON.stringify({ ...layout, windows, activeWindowId }),
    );
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

export function clearSavedLayout(): void {
  try {
    window.localStorage.removeItem(LAYOUT_KEY);
  } catch {
    // Ignore.
  }
}

class PreferencesStore {
  private prefs: DesktopPreferences = loadPreferences();
  private listeners = new Set<() => void>();

  getSnapshot = (): DesktopPreferences => this.prefs;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  update = (patch: Partial<DesktopPreferences>): DesktopPreferences => {
    const next: DesktopPreferences = {
      ...this.prefs,
      ...patch,
    };
    this.prefs = next;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures.
    }
    this.emit();
    return next;
  };

  reset = (): DesktopPreferences => {
    this.prefs = { ...DEFAULT_PREFERENCES };
    try {
      window.localStorage.removeItem(PREFS_KEY);
    } catch {
      // Ignore.
    }
    clearSavedLayout();
    this.emit();
    return this.prefs;
  };

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}

export const preferencesStore = new PreferencesStore();

export function usePreferences(): DesktopPreferences {
  return useSyncExternalStore(
    preferencesStore.subscribe,
    preferencesStore.getSnapshot,
    preferencesStore.getSnapshot,
  );
}
