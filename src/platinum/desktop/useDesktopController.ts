import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MENU_HEIGHT,
  STRIP_HEIGHT,
  centeredBounds,
  sanitizeLayout,
  windowIdentity,
} from '../model';
import type { MenuRequest } from '../overlays';
import type {
  DesktopAPI,
  DesktopLayout,
  DesktopProps,
  DesktopWindow,
  DesktopViewport,
  DialogOptions,
  DialogResult,
  MenuItem,
  Point,
  WindowParams,
} from '../types';

function initialState(props: DesktopProps): DesktopLayout {
  const state = sanitizeLayout(props.initialLayout, props.apps);
  if (props.initialLayout?.version === 1) return state;
  for (const initial of props.initialWindows ?? []) {
    const app = props.apps.find((candidate) => candidate.id === initial.appId);
    if (!app) continue;
    const params = initial.params ?? {};
    const id = windowIdentity(app, params);
    if (state.windows.some((window) => window.id === id)) continue;
    const index = state.windows.length;
    state.windows.push({
      id,
      appId: app.id,
      title: initial.title ?? app.title,
      params,
      x: 64 + index * 36,
      y: 56 + index * 30,
      width: app.defaultSize?.width ?? 540,
      height: app.defaultSize?.height ?? 360,
      cascade: index,
      shaded: false,
      zoomed: false,
    });
    state.activeWindowId = id;
  }
  return state;
}

/** Keep slot zero for the initial window, even while it is closed. */
function cascadeSlot(windows: DesktopWindow[], first: boolean): number {
  if (first) return 0;
  const occupied = new Set(windows.map((win) => win.cascade));
  for (let slot = 1; slot <= 6; slot++) {
    if (!occupied.has(slot)) return slot;
  }
  return 1 + (windows.length % 6);
}

/** Owns the persisted layout and stable commands shared by every application. */
export function useDesktopController(
  props: DesktopProps,
  viewport: DesktopViewport,
) {
  const [savedLayout, setLayout] = useState<DesktopLayout>(() =>
    initialState(props),
  );
  const initialApp = props.apps.find(
    (app) => app.id === props.initialWindows?.[0]?.appId,
  );
  const layout = useMemo(() => {
    if (viewport.width < 600) return savedLayout;
    const origin =
      initialApp && centeredBounds(initialApp, viewport, props.icons.length);
    const menu = viewport.menuHeight ?? MENU_HEIGHT;
    const strip = viewport.stripHeight ?? STRIP_HEIGHT;
    return {
      ...savedLayout,
      windows: savedLayout.windows.map((win) => {
        if (win.zoomed)
          return {
            ...win,
            x: 6,
            y: menu + 8,
            width: viewport.width - 12,
            height: viewport.height - menu - strip - 22,
          };
        if (win.cascade === undefined || !origin) return win;
        if (win.cascade === 0) {
          const app = props.apps.find((item) => item.id === win.appId);
          const bounds =
            app && app !== initialApp
              ? centeredBounds(app, viewport, props.icons.length)
              : origin;
          return { ...win, ...bounds };
        }
        return {
          ...win,
          x: origin.x + win.cascade * 30,
          y: origin.y + win.cascade * 28,
        };
      }),
    };
  }, [savedLayout, initialApp, props.apps, props.icons.length, viewport]);
  // Keep the tab sequence in opening order while the saved array tracks stacking.
  const [frameOrder, setFrameOrder] = useState(() =>
    layout.windows.map((win) => win.id),
  );
  const propsRef = useRef(props);
  propsRef.current = props;
  const [overview, setOverview] = useState(false);
  const [menu, setMenu] = useState<MenuRequest | null>(null);
  const menuCounter = useRef(0);
  const [dialogs, setDialogs] = useState<
    Array<{
      id: number;
      options: DialogOptions;
      resolve: (result: DialogResult) => void;
    }>
  >([]);
  const dialogCounter = useRef(0);
  const closeHandlers = useRef(
    new Map<string, () => boolean | Promise<boolean>>(),
  );
  const closing = useRef(new Set<string>());
  useEffect(() => {
    // Persist user actions, not temporary geometry from a resize or rotation.
    propsRef.current.onLayoutChange?.(savedLayout);
  }, [savedLayout]);

  const activateWindow = useCallback((id: string, reveal = false) => {
    setOverview(false);
    setLayout((current) => {
      const target = current.windows.find((item) => item.id === id);
      if (!target) return current;
      if (
        current.activeWindowId === id &&
        (!target.shaded || !reveal) &&
        current.windows.at(-1)?.id === id
      )
        return current;
      return {
        ...current,
        activeWindowId: id,
        windows: [
          ...current.windows.filter((item) => item.id !== id),
          { ...target, shaded: reveal ? false : target.shaded },
        ],
      };
    });
  }, []);
  const focusWindow = useCallback(
    (id: string) => activateWindow(id, true),
    [activateWindow],
  );
  const focusDesktop = useCallback(
    () =>
      setLayout((current) =>
        current.activeWindowId === null
          ? current
          : { ...current, activeWindowId: null },
      ),
    [],
  );
  const openApp = useCallback(
    (
      appId: string,
      params: WindowParams = {},
      options?: { title?: string },
    ) => {
      const app = propsRef.current.apps.find(
        (candidate) => candidate.id === appId,
      );
      if (!app) return '';
      const id = windowIdentity(app, params);
      setFrameOrder((ids) => (ids.includes(id) ? ids : [...ids, id]));
      setOverview(false);
      setLayout((current) => {
        const existing = current.windows.find((item) => item.id === id);
        const index = cascadeSlot(
          current.windows,
          app.centered || appId === propsRef.current.initialWindows?.[0]?.appId,
        );
        const next: DesktopWindow = existing
          ? {
              ...existing,
              shaded: false,
              title: options?.title ?? existing.title,
            }
          : {
              id,
              appId,
              params,
              title: options?.title ?? app.title,
              x: 60 + index * 26,
              y: 48 + index * 28,
              width: app.defaultSize?.width ?? 540,
              height: app.defaultSize?.height ?? 360,
              cascade: index,
              shaded: false,
              zoomed: false,
            };
        return {
          ...current,
          activeWindowId: id,
          windows: [...current.windows.filter((item) => item.id !== id), next],
        };
      });
      return id;
    },
    [],
  );
  const closeWindow = useCallback(async (id: string): Promise<boolean> => {
    if (closing.current.has(id)) return false;
    closing.current.add(id);
    try {
      if ((await closeHandlers.current.get(id)?.()) === false) return false;
      setFrameOrder((ids) => ids.filter((frameId) => frameId !== id));
      setLayout((current) => {
        const remaining = current.windows.filter((item) => item.id !== id);
        return {
          ...current,
          windows: remaining,
          activeWindowId:
            current.activeWindowId === id
              ? (remaining.at(-1)?.id ?? null)
              : current.activeWindowId,
        };
      });
      return true;
    } finally {
      closing.current.delete(id);
    }
  }, []);
  const setTitle = useCallback(
    (id: string, title: string) =>
      setLayout((current) =>
        current.windows.find((win) => win.id === id)?.title === title
          ? current
          : {
              ...current,
              windows: current.windows.map((win) =>
                win.id === id ? { ...win, title } : win,
              ),
            },
      ),
    [],
  );
  const arrangeIcons = useCallback(
    () =>
      setLayout((current) => ({
        ...current,
        icons: {},
      })),
    [],
  );
  const openMenu = useCallback((request: Omit<MenuRequest, 'id'>) => {
    if (request.items.length)
      setMenu({
        ...request,
        id: ++menuCounter.current,
      });
  }, []);
  const contextMenu = useCallback(
    (items: MenuItem[], point: Point) => {
      openMenu({
        items,
        point,
        opener:
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
      });
    },
    [openMenu],
  );
  const dialog = useCallback(
    (options: DialogOptions) =>
      new Promise<DialogResult>((resolve) => {
        setMenu(null);
        setDialogs((queue) => [
          ...queue,
          { id: ++dialogCounter.current, options, resolve },
        ]);
      }),
    [],
  );
  const beforeClose = useCallback(
    (id: string, handler: () => boolean | Promise<boolean>) => {
      closeHandlers.current.set(id, handler);
      return () => {
        if (closeHandlers.current.get(id) === handler)
          closeHandlers.current.delete(id);
      };
    },
    [],
  );
  const api = useMemo<DesktopAPI>(
    () => ({
      windows: layout.windows,
      activeWindowId: layout.activeWindowId,
      openApp,
      closeWindow,
      focusWindow,
      setTitle,
      arrangeIcons,
      contextMenu,
      dialog,
      beforeClose,
      showAllWindows: () => setOverview((current) => !current),
    }),
    [
      layout.windows,
      layout.activeWindowId,
      openApp,
      closeWindow,
      focusWindow,
      setTitle,
      arrangeIcons,
      contextMenu,
      dialog,
      beforeClose,
    ],
  );
  useEffect(() => {
    propsRef.current.onReady?.(api);
  }, [api]);
  const toggleShade = (id: string) =>
    setLayout((current) => ({
      ...current,
      windows: current.windows.map((win) =>
        win.id === id ? { ...win, shaded: !win.shaded } : win,
      ),
    }));
  const toggleZoom = (id: string) =>
    setLayout((current) => ({
      ...current,
      windows: current.windows.map((win) =>
        win.id !== id
          ? win
          : win.zoomed
            ? {
                ...win,
                ...(win.restoreBounds ?? win),
                zoomed: false,
                restoreBounds: undefined,
              }
            : {
                ...win,
                restoreBounds: {
                  x: win.x,
                  y: win.y,
                  width: win.width,
                  height: win.height,
                },
                shaded: false,
                zoomed: true,
              },
      ),
    }));
  const dialogRequest = dialogs[0];
  const resolveDialog = (result: DialogResult) => {
    if (!dialogRequest) return;
    dialogRequest.resolve(result);
    setDialogs((current) => current.slice(1));
  };
  return {
    layout,
    frameOrder,
    setLayout,
    overview,
    setOverview,
    menu,
    openMenu,
    dismissMenu: () => setMenu(null),
    dialogRequest,
    resolveDialog,
    api,
    activateWindow,
    focusDesktop,
    toggleShade,
    toggleZoom,
  };
}
