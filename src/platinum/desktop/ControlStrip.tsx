import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { MouseEvent } from 'react';
import { PixelIcon } from '../controls';
import type { MenuRequest } from '../overlays';
import type { DesktopProps, MenuItem } from '../types';
import type { AppLauncherItem } from './menus';

interface ControlStripProps extends Pick<
  DesktopProps,
  'controlStrip' | 'onControlStripChange' | 'wallpaper' | 'connectionStatus'
> {
  appearance?: () => void;
  shortcuts: AppLauncherItem[];
  windowItems: MenuItem[];
  menu: MenuRequest | null;
  dismissMenu: () => void;
  openMenu: (event: MouseEvent<HTMLButtonElement>, items: MenuItem[]) => void;
}

const initialStripScroll = { overflow: false, left: false, right: false };

export function ControlStrip({
  controlStrip,
  onControlStripChange,
  wallpaper,
  connectionStatus,
  appearance,
  shortcuts,
  windowItems,
  menu,
  dismissMenu,
  openMenu,
}: ControlStripProps) {
  const [stripExpanded, setStripExpanded] = useState(controlStrip ?? true);
  const stripModules = useRef<HTMLDivElement>(null);
  const [stripScroll, setStripScroll] = useState(initialStripScroll);
  const handle = useRef<HTMLButtonElement>(null);
  const openModule = menu?.opener?.dataset.stripMenu;
  const connectionMessage =
    connectionStatus === 'offline'
      ? 'Server unavailable — changes need a connection'
      : connectionStatus === 'connecting'
        ? 'Connecting to the local server…'
        : 'Connected to the local server';
  useLayoutEffect(() => {
    const opener = menu?.opener;
    if (!opener) return;
    if (
      opener.isConnected &&
      (openModule !== 'connection' ||
        menu.items[0]?.label === connectionMessage)
    )
      return;
    // A removed module or outdated status must not leave an orphaned popup.
    dismissMenu();
    (opener.isConnected ? opener : handle.current)?.focus({
      preventScroll: true,
    });
  }, [
    menu,
    openModule,
    connectionMessage,
    dismissMenu,
    stripExpanded,
    appearance,
    connectionStatus,
  ]);
  const menuButton = (id: string) => ({
    'data-strip-menu': id,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': openModule === id,
    'aria-controls':
      openModule === id && menu ? `p9-menu-${menu.id}` : undefined,
  });
  const hasAppearance = !!appearance;
  const hasConnection = !!connectionStatus;
  useEffect(() => {
    setStripExpanded(controlStrip ?? true);
  }, [controlStrip]);
  const measureStrip = useCallback(() => {
    const element = stripModules.current;
    if (!element) return;
    const { scrollLeft, clientWidth, scrollWidth } = element;
    // The body's inner width includes any visible arrows. Compare against all
    // of that space so the arrows can disappear as soon as the modules fit.
    const overflow = scrollWidth > element.parentElement!.clientWidth;
    const left = scrollLeft >= 1;
    const right = Math.ceil(scrollLeft + clientWidth) < scrollWidth;
    setStripScroll((current) =>
      current.overflow === overflow &&
      current.left === left &&
      current.right === right
        ? current
        : { overflow, left, right },
    );
  }, []);
  useEffect(() => {
    const element = stripModules.current;
    if (!element) {
      setStripScroll(initialStripScroll);
      return;
    }
    const observer = new ResizeObserver(measureStrip);
    observer.observe(element);
    measureStrip();
    return () => observer.disconnect();
  }, [
    hasAppearance,
    hasConnection,
    measureStrip,
    shortcuts.length,
    stripExpanded,
  ]);
  return (
    <div
      className={`p9-control-strip ${stripExpanded ? 'is-expanded' : ''}`}
      role="group"
      aria-label="Control Strip"
    >
      {stripExpanded && (
        <div className="p9-strip-body">
          <button
            type="button"
            className="p9-strip-well"
            aria-label="Scroll Control Strip left"
            hidden={!stripScroll.overflow}
            disabled={!stripScroll.left}
            onClick={() => stripModules.current?.scrollBy({ left: -31 })}
          >
            <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
              <path
                d="M5.5 1.5h1v6h-1l-4-3z"
                fill="none"
                stroke="currentColor"
              />
            </svg>
          </button>
          <div
            className="p9-strip-modules"
            ref={stripModules}
            onScroll={measureStrip}
          >
            {appearance && (
              <button
                type="button"
                className="p9-strip-module"
                aria-label="Appearance"
                {...menuButton('appearance')}
                onClick={(event) =>
                  openMenu(event, [
                    { label: 'Appearance…', action: appearance },
                    { separator: true },
                    {
                      label: `Desktop: ${wallpaper ?? 'lavender'}`,
                      disabled: true,
                    },
                  ])
                }
              >
                <span className="p9-strip-face">
                  <PixelIcon name="appearance" size={16} />
                  <span className="p9-strip-triangle" />
                </span>
              </button>
            )}
            {shortcuts.map(({ id, label, icon, action }) => (
              <button
                key={id}
                type="button"
                className="p9-strip-module p9-strip-shortcut"
                aria-label={`Open ${label}`}
                title={`Open ${label}`}
                onClick={action}
              >
                <span className="p9-strip-face">
                  <PixelIcon name={icon} size={16} />
                </span>
              </button>
            ))}
            <button
              type="button"
              className="p9-strip-module"
              aria-label="Switch Window"
              {...menuButton('windows')}
              onClick={(event) => openMenu(event, windowItems)}
            >
              <span className="p9-strip-face">
                <PixelIcon name="windows" size={16} />
                <span className="p9-strip-triangle" />
              </span>
            </button>
            {connectionStatus && (
              <button
                type="button"
                className="p9-strip-module"
                aria-label={`Connection: ${connectionStatus}`}
                {...menuButton('connection')}
                onClick={(event) =>
                  openMenu(event, [
                    {
                      label: connectionMessage,
                      disabled: true,
                    },
                  ])
                }
              >
                <span className="p9-strip-face">
                  <PixelIcon name="network" size={16} />
                  <span
                    className={`p9-connection-light is-${connectionStatus}`}
                  />
                  <span className="p9-strip-triangle" />
                </span>
              </button>
            )}
          </div>
          <button
            type="button"
            className="p9-strip-well p9-strip-well-right"
            aria-label="Scroll Control Strip right"
            hidden={!stripScroll.overflow}
            disabled={!stripScroll.right}
            onClick={() => stripModules.current?.scrollBy({ left: 31 })}
          >
            <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
              <path
                d="M2.5 1.5h-1v6h1l4-3z"
                fill="none"
                stroke="currentColor"
              />
            </svg>
          </button>
        </div>
      )}
      <button
        type="button"
        ref={handle}
        className="p9-strip-handle"
        aria-label={`${stripExpanded ? 'Collapse' : 'Expand'} Control Strip`}
        aria-expanded={stripExpanded}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          const next = !stripExpanded;
          setStripExpanded(next);
          onControlStripChange?.(next);
        }}
      >
        <svg
          width="18"
          height="24"
          viewBox="0 0 18 24"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <path className="p9-tab-face" d="M0.5.5h9l4 3 3 6v5l-3 6-4 3h-9z" />
          <path
            className="p9-tab-light"
            d="M1 1h8l4 3 2 5M1 2v20"
            fill="none"
          />
          <path className="p9-tab-shadow" d="M2 22h7l4-3 2-5v-4" fill="none" />
          <path
            className="p9-tab-grip"
            d="M5 6h2v2H5zm0 4h2v2H5zm0 4h2v2H5zm0 4h2v2H5z"
          />
        </svg>
      </button>
    </div>
  );
}
