import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Desktop } from './platinum';
import type {
  AppDefinition,
  AppWindowProps,
  DesktopAPI,
  DesktopIcon,
  DesktopLayout,
  MenuItem,
} from './platinum';
import { AboutApp } from './apps/AboutApp';
import { AppearanceApp } from './apps/AppearanceApp';
import { CofyApp, COFY_URL } from './apps/cofy-x/CofyApp';
import { FinderApp } from './apps/FinderApp';
import { LetterWindow } from './apps/letter/LetterWindow';
import { NotesApp } from './apps/NotesApp';
import { WelcomeApp } from './apps/WelcomeApp';

const LazyTerminal = lazy(() =>
  import('./apps/TerminalApp').then((m) => ({ default: m.TerminalApp })),
);

function TerminalWindow(props: AppWindowProps) {
  return (
    <Suspense
      fallback={
        <div className="app-pad" style={{ fontSize: 11 }}>
          Loading Terminal…
        </div>
      }
    >
      <LazyTerminal {...props} />
    </Suspense>
  );
}
import { homeFs } from './fs/homeFs';
import { desktopBridge } from './kernel/desktopBridge';
import { kernelManager } from './kernel/kernelManager';
import {
  loadSavedLayout,
  preferencesStore,
  saveLayout,
  usePreferences,
} from './state/preferences';

const DESK_URL = 'https://me.rcyw.fun/desk/';
const GITHUB_URL = 'https://github.com/rcyw';

export function App() {
  const prefs = usePreferences();
  const desktopRef = useRef<DesktopAPI | null>(null);
  const [desktopKey, setDesktopKey] = useState(0);
  const [initialLayout, setInitialLayout] = useState<DesktopLayout | undefined>(
    () => loadSavedLayout(),
  );

  const handleFactoryReset = useCallback(() => {
    void kernelManager.resetPersistentDisk();
    homeFs.reset();
    preferencesStore.reset();
    setInitialLayout(undefined);
    setDesktopKey((k) => k + 1);
  }, []);

  useEffect(() => {
    desktopBridge.setFactoryResetHandler(handleFactoryReset);
  }, [handleFactoryReset]);

  const apps = useMemo<AppDefinition[]>(
    () => [
      {
        id: 'welcome',
        title: 'Welcome — Wayne (@rcyw)',
        menuTitle: 'Welcome',
        icon: 'wayne-cat',
        defaultSize: { width: 600, height: 518 },
        minSize: { width: 340, height: 340 },
        windowKey: () => 'welcome',
        component: WelcomeApp,
      },
      {
        id: 'cofy-x',
        title: 'cofy-x',
        icon: 'cofy-x',
        centered: true,
        defaultSize: { width: 600, height: 518 },
        minSize: { width: 320, height: 240 },
        component: CofyApp,
      },
      {
        id: 'terminal',
        title: 'Terminal',
        icon: 'terminal',
        defaultSize: { width: 650, height: 430 },
        minSize: { width: 340, height: 260 },
        component: TerminalWindow,
      },
      {
        id: 'finder',
        title: 'Wayne HD',
        icon: 'disk',
        defaultSize: { width: 520, height: 370 },
        minSize: { width: 320, height: 240 },
        windowKey: (params) => `finder:${params.path || '/'}`,
        component: FinderApp,
      },
      {
        id: 'notes',
        title: 'SimpleText',
        icon: 'notes',
        launchable: false,
        defaultSize: { width: 540, height: 400 },
        minSize: { width: 300, height: 240 },
        windowKey: (params) => `notes:${params.path || '/README.md'}`,
        component: NotesApp,
      },
      {
        id: 'letter',
        title: '给居居 — SimpleText',
        menuTitle: 'SimpleText',
        icon: 'notes',
        launchable: false,
        centered: true,
        defaultSize: { width: 640, height: 670 },
        minSize: { width: 310, height: 260 },
        component: LetterWindow,
      },
      {
        id: 'appearance',
        title: 'Appearance',
        icon: 'appearance',
        defaultSize: { width: 470, height: 490 },
        minSize: { width: 320, height: 320 },
        windowKey: () => 'appearance',
        component: AppearanceApp,
      },
      {
        id: 'about',
        title: 'About This Computer',
        icon: 'info',
        launchable: false,
        defaultSize: { width: 470, height: 475 },
        minSize: { width: 320, height: 320 },
        windowKey: () => 'about',
        component: AboutApp,
      },
    ],
    [],
  );

  const icons = useMemo<DesktopIcon[]>(
    () => [
      {
        id: 'icon-hd',
        label: 'Wayne HD',
        icon: 'disk',
        appId: 'finder',
        params: { path: '/' },
      },
      {
        id: 'icon-desk',
        label: 'Wayne’s Desk',
        icon: 'desk-lamp',
        onOpen: () => desktopBridge.openExternal(DESK_URL),
      },
      {
        id: 'icon-cofy',
        label: 'cofy-x',
        icon: 'cofy-x',
        appId: 'cofy-x',
      },
      {
        id: 'icon-terminal',
        label: 'Terminal',
        icon: 'terminal',
        appId: 'terminal',
      },
      {
        id: 'icon-readme',
        label: 'README.md',
        icon: 'document',
        appId: 'notes',
        params: { path: '/README.md' },
      },
      {
        id: 'icon-appearance',
        label: 'Appearance',
        icon: 'appearance',
        appId: 'appearance',
      },
    ],
    [],
  );

  const buildDesktopMenu = useCallback(
    (_ids: string[], desktop: DesktopAPI): MenuItem[] => [
      {
        label: 'Open Terminal (Alpine Linux)',
        action: () => desktop.openApp('terminal'),
      },
      {
        label: 'Open Wayne HD (/home/wayne)',
        action: () => desktop.openApp('finder', { path: '/' }),
      },
      { separator: true },
      {
        label: 'Open Wayne’s Desk ↗',
        action: () => desktopBridge.openExternal(DESK_URL),
      },
      {
        label: 'Open cofy-x on GitHub ↗',
        action: () => desktopBridge.openExternal(COFY_URL),
      },
      {
        label: 'Open @rcyw on GitHub ↗',
        action: () => desktopBridge.openExternal(GITHUB_URL),
      },
      { separator: true },
      {
        label: 'Appearance…',
        action: () => desktop.openApp('appearance'),
      },
      {
        label: 'About This Computer',
        action: () => desktop.openApp('about'),
      },
    ],
    [],
  );

  return (
    <Desktop
      key={desktopKey}
      apps={apps}
      icons={icons}
      initialLayout={initialLayout}
      initialWindows={[{ appId: 'welcome' }]}
      wallpaper={prefs.wallpaper}
      animateTwilight={prefs.animateTwilight}
      onOpenLetter={() => desktopRef.current?.openApp('letter')}
      controlStrip={prefs.controlStrip}
      controlStripApps={['welcome', 'finder', 'terminal']}
      iconSnap={prefs.iconSnap}
      onReady={(desktop) => {
        desktopRef.current = desktop;
        desktopBridge.setDesktop(desktop);
      }}
      onLayoutChange={(layout) => saveLayout(layout)}
      onDesktopMenu={buildDesktopMenu}
      onAppearance={() => desktopRef.current?.openApp('appearance')}
      onAbout={() => desktopRef.current?.openApp('about')}
      onHelp={() => desktopRef.current?.openApp('welcome')}
      helpLabel="Welcome"
      onControlStripChange={(controlStrip) =>
        preferencesStore.update({ controlStrip })
      }
    />
  );
}
