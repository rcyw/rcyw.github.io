import { useId } from 'react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ProgressHTMLAttributes,
  ReactNode,
} from 'react';
import type { IconName } from './types';
import deskLamp from './desk-lamp.svg';

export { Select } from './select';

/** Original 32-cell object drawings with single-cell outlines and bevel highlights. */
export function PixelIcon({
  name,
  size = 32,
  className = '',
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const common = {
    stroke: '#262626',
    strokeWidth: 1,
    strokeLinejoin: 'miter' as const,
  };
  return (
    <svg
      className={`p9-pixel-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {name === 'disk' ? (
        <g {...common}>
          <path fill="#b9b9b9" d="M3.5 13.5l5-9h17l4 9v13h-26z" />
          <path fill="#eee" d="M4.5 13.5l5-8h15l4 8z" />
          <path fill="#aaa" d="M4.5 15.5h24v10h-24z" />
          <path stroke="#fff" fill="none" d="M5 16h22M5 17v7M10 7h14" />
          <path stroke="#777" fill="none" d="M6 24h20" />
          <path fill="#444" d="M7.5 18.5h10v2h-10z" />
          <path fill="#5e9c5e" d="M24.5 19.5h2v2h-2z" />
        </g>
      ) : name === 'folder' ? (
        <g {...common}>
          <path fill="#9daacc" d="M2.5 8.5h10l3-3h10l3 4v18h-26z" />
          <path fill="#d5dff5" d="M2.5 12.5h27l-2 15h-25z" />
          <path
            fill="none"
            stroke="#f6f8ff"
            d="M4 14h24M4 15v11M4 10h9l3-3h9"
          />
          <path fill="none" stroke="#8d99b6" d="M6 26h20l2-11" />
          <path fill="none" stroke="#bac6e1" d="M4 17h24M5 19h22" />
        </g>
      ) : name === 'trash' ? (
        <g {...common}>
          <path fill="#a7a7a7" d="M7.5 7.5h19l-2 23h-15z" />
          <path fill="#ddd" d="M8.5 8.5h17l-2 21h-13z" />
          <path fill="#ddd" d="M5.5 4.5h23v4h-23zM12.5 1.5h9v3h-9z" />
          <path
            stroke="#fff"
            fill="none"
            d="M7 6h20M10 10l1 18M14 11v15M19 11v15M23 10l-1 18"
          />
          <path stroke="#777" fill="none" d="M13 11v15M18 11v15M22 11l-1 15" />
          <path stroke="#aaa" d="M12 28h10" />
        </g>
      ) : name === 'platinum' ? (
        <g transform="scale(2)">
          <path fill="currentColor" d="M4 2h8l3 4v1l-7 7-7-7V6z" />
          <path fill="#a39fb8" d="M5 3h6l2 3H3z" />
          <path fill="#fbfaff" d="M5 3h3L6 6H3z" />
          <path fill="#d7d4e5" d="M8 3h2l1 3H6z" />
          <path fill="#a39fb8" d="M3 7h10l-5 5z" />
          <path fill="#e2dfef" d="M6 7h4l-2 5z" />
          <path fill="#68647f" d="M10 7h3l-5 5z" />
        </g>
      ) : name === 'computer' ? (
        <g {...common}>
          <path fill="#bcbcbc" d="M5.5 1.5h21v22h-21zM3.5 27.5h25v3h-25z" />
          <path fill="#eee" d="M6.5 2.5h19v19h-19zM12.5 23.5h7v4h-7z" />
          <path fill="#666" d="M8.5 4.5h15v13h-15z" />
          <path fill="#b9bee8" stroke="none" d="M10 6h12v10H10z" />
          <path fill="none" stroke="#333399" d="M12 9v2m7-2v2m-5 2h4l1-1" />
          <path stroke="#fff" d="M7 3h17M5 28h22" />
          <path stroke="#999" d="M8 19h11M24 19h1M7 29h18" />
        </g>
      ) : name === 'desk-lamp' ? (
        <image href={deskLamp} width="32" height="32" />
      ) : name === 'desktop' ? (
        <>
          <rect x="2" y="4" width="28" height="24" fill="currentColor" />
          <rect x="4" y="6" width="24" height="20" fill="#bdbdbd" />
          <rect x="4" y="6" width="24" height="2" fill="#f1f1f1" />
          <rect x="6" y="8" width="20" height="16" fill="#8585ae" />
          <rect x="6" y="8" width="20" height="2" fill="#ddd" />
          <rect x="20" y="12" width="4" height="4" fill="#f3f1f8" />
          <rect x="20" y="18" width="4" height="4" fill="#e8e6d9" />
        </>
      ) : name === 'windows' ? (
        <>
          <rect x="8" y="4" width="22" height="18" fill="#262626" />
          <rect x="10" y="6" width="18" height="14" fill="#ddd" />
          <rect x="10" y="6" width="18" height="4" fill="#a0a0a0" />
          <rect x="2" y="10" width="22" height="18" fill="#262626" />
          <rect x="4" y="12" width="18" height="14" fill="#f6f6f6" />
          <rect x="4" y="12" width="18" height="4" fill="#9999c6" />
        </>
      ) : name === 'terminal' ? (
        <g {...common}>
          <path fill="#aaa" d="M2.5 3.5h27v23h-27z" />
          <path fill="#ddd" d="M3.5 4.5h25v21h-25z" />
          <path fill="#171717" d="M5.5 6.5h21v15h-21z" />
          <path stroke="#fff" fill="none" d="M4 5h23M4 6v18" />
          <path stroke="#ddd" fill="none" d="m8 10 4 3-4 3m7 0h6" />
          <path stroke="#777" d="M6 24h15M24 24h2" />
          <path fill="#bbb" d="M1.5 28.5h29v2h-29z" />
          <path stroke="#fff" d="M3 29h25" />
        </g>
      ) : name === 'appearance' ? (
        <g {...common}>
          <path fill="#bbb" d="M1.5 4.5h29v23h-29z" />
          <path fill="#eee" d="M2.5 5.5h27v21h-27z" />
          <path fill="#7070a5" d="M4.5 7.5h23v16h-23z" />
          <path stroke="none" fill="#a6a6cf" d="M5 8h22v8H5z" />
          <path stroke="none" fill="#e7e1a9" d="M22 9h3v3h-3z" />
          <path stroke="none" fill="#7373a6" d="M5 17l6-6 8 10h8v2H5z" />
          <path stroke="none" fill="#525284" d="M15 23l7-8 5 4v4z" />
          <path stroke="#fff" d="M3 6h25M3 7v18" />
          <path stroke="#999" d="M4 25h23" />
        </g>
      ) : name === 'gallery' ? (
        <g {...common}>
          <path fill="#ccc" d="M2.5 2.5h27v27h-27z" />
          <path stroke="#fff" d="M3 3h25M3 4v24" />
          <path fill="#d8d8ee" d="M5.5 6.5h9v7h-9z" />
          <path fill="#7777a8" d="M18.5 6.5h7v7h-7z" />
          <path fill="#eee" d="M5.5 18.5h9v7h-9z" />
          <path fill="#9999bf" d="M18.5 18.5h7v7h-7z" />
          <path stroke="#fff" d="M6 7h7M19 7h5M6 19h7M19 19h5" />
          <path stroke="#333399" d="M7 22h5M20 21l1 2 3-3" />
        </g>
      ) : name === 'network' ? (
        <g {...common}>
          <path fill="none" d="M15.5 12v6h-10v4m10-4h11v4" />
          <path stroke="#fff" fill="none" d="M16.5 13v6h-10v2m10-2h11v2" />
          <path
            fill="#ddd"
            d="M9.5 1.5h13v10h-13zM1.5 21.5h10v9h-10zM21.5 21.5h9v9h-9z"
          />
          <path
            fill="#9999cc"
            d="M11.5 3.5h9v5h-9zM3.5 23.5h6v4h-6zM23.5 23.5h5v4h-5z"
          />
          <path stroke="#fff" d="M10 2h11M2 22h8M22 22h7" />
          <path stroke="#888" d="M12 10h5M3 29h4M23 29h3" />
        </g>
      ) : name === 'save' ? (
        <g {...common}>
          <path fill="#7777aa" d="M3.5 1.5h21l4 4v25h-25z" />
          <path stroke="#aaaacc" fill="none" d="M4 2h20M4 3v26" />
          <path fill="#bbb" d="M8.5 1.5h14v12h-14z" />
          <path fill="#555" d="M17.5 3.5h3v7h-3z" />
          <path fill="#fafafa" d="M8.5 18.5h15v12h-15z" />
          <path fill="#ccf" stroke="none" d="M9 19h14v3H9z" />
          <path stroke="#aaa" d="M11 24h10M11 27h8" />
          <path stroke="#fff" d="M10 3h5M10 4v7" />
        </g>
      ) : name === 'wayne-cat' ? (
        <g stroke="none">
          {/* Classic Platinum 9 beveled icon tile */}
          <rect x="1" y="1" width="30" height="30" fill="#262626" />
          <rect x="2" y="2" width="28" height="28" fill="#cccccc" />
          <path fill="#ffffff" d="M2 2h28v1H3v26H2z" />
          <path fill="#808080" d="M29 3h1v27H3v-1h26z" />
          {/* Inset portrait well */}
          <rect x="4" y="4" width="24" height="24" fill="#6f6f6f" />
          <path fill="#ffffff" d="M27 5h1v23H5v-1h22z" />
          <rect x="5" y="5" width="22" height="22" fill="#ece8de" />
          {/* Subtle warm room backdrop shadow matching original photo */}
          <rect x="13" y="5" width="12" height="8" fill="#d9d4c8" />
          {/* Cat outer silhouette (round-cheeked gray British Shorthair) */}
          <path
            fill="#3b3e46"
            d="M8 6h2v1h1v1h1v1h7V9h1V8h1V7h2v1h1v4h1v5h-1v3h-1v2h-1v5H6v-3h1v-3h1v-2H7v-5h1v-2H7V7h1z"
          />
          {/* Main blue-gray coat */}
          <path
            fill="#636773"
            d="M8 7h1v1h1v1h2v1h7V9h2V8h2v4h1v5h-1v3h-1v2h-1v5H7v-3h1v-3h1v-2H8v-5h1v-2H8z"
          />
          {/* Ear interiors & rim highlights */}
          <path fill="#4a4d57" d="M9 8h1v2H9zM22 9h1v2h-1z" />
          <path fill="#aeb3bf" d="M8 7h1v1H8zM21 8h2v1h-2z" />
          {/* Soft forehead, plump cheeks & fluffy chest highlights */}
          <path
            fill="#808594"
            d="M12 10h8v1h-8zM8 14h2v4H8zM22 14h2v4h-2zM12 17h2v2h-2zM18 17h3v2h-3zM9 22h3v2H9zM10 25h4v2h-4zM16 24h3v2h-3z"
          />
          <path
            fill="#9ba0ae"
            d="M14 10h4v1h-4zM9 15h1v2H9zM23 15h1v2h-1zM13 17h1v1h-1zM19 17h1v1h-1z"
          />
          {/* Deep chin & neck fur shadow */}
          <path
            fill="#484b55"
            d="M13 20h6v2h-6zM14 22h4v1h-4zM8 21h2v1H8zM12 23h2v1h-2z"
          />
          {/* Left eye: round dark pupil + warm amber lower rim + crisp white glint */}
          <rect x="11" y="12" width="3" height="3" fill="#18181d" />
          <rect x="11" y="14" width="2" height="1" fill="#cfa04a" />
          <rect x="13" y="14" width="1" height="1" fill="#a87b30" />
          <rect x="12" y="12" width="1" height="1" fill="#ffffff" />
          {/* Right eye: aligned horizontally with left eye */}
          <rect x="19" y="12" width="3" height="3" fill="#18181d" />
          <rect x="19" y="14" width="2" height="1" fill="#cfa04a" />
          <rect x="21" y="14" width="1" height="1" fill="#a87b30" />
          <rect x="20" y="12" width="1" height="1" fill="#ffffff" />
          {/* Cute dark nose (centered between eyes) */}
          <path fill="#1d1e24" d="M15 15h3v1h-1v1h-1v-1h-1z" />
          {/* Mouth cleft shadow */}
          <path fill="#2d2f36" d="M14 18h1v1h-1zM18 18h1v1h-1z" />
          {/* Signature pink blep tongue! */}
          <rect x="15" y="18" width="3" height="2" fill="#e6798f" />
          <rect x="16" y="18" width="2" height="1" fill="#ffb8c6" />
        </g>
      ) : name === 'cofy-x' ? (
        <g stroke="none">
          {/* Classic Platinum 9 striped mini-window badge */}
          <rect x="2" y="3" width="28" height="26" fill="#262626" />
          <rect x="3" y="4" width="26" height="24" fill="#dcdcdc" />
          <path fill="#ffffff" d="M3 4h26v1H4v22H3z" />
          <path fill="#999999" d="M28 5h1v23H4v-1h24z" />
          {/* Mini striped title bar */}
          <rect x="3" y="9" width="26" height="1" fill="#262626" />
          <path fill="#8e8e98" d="M9 5h18v1H9zM9 7h18v1H9z" />
          <rect x="5" y="5" width="3" height="3" fill="#262626" />
          <rect x="6" y="6" width="1" height="1" fill="#ffffff" />
          {/* Inset window canvas */}
          <rect x="5" y="11" width="22" height="15" fill="#9a9aa2" />
          <rect x="6" y="12" width="21" height="14" fill="#ffffff" />
          <rect x="6" y="12" width="20" height="13" fill="#f3f3f6" />
          {/* cofy-x CX monogram: charcoal C curve with signature top-right slit */}
          <path
            fill="#262626"
            d="M11 14h5v1h1v1h-2v-1h-4v1h-1v5h1v1h4v-1h1v1h-1v1h-5v-1H9v-1H8v-5h1v-1h2z"
          />
          {/* cofy-x signature blue X sweeping seamlessly from C bottom-right */}
          <path
            fill="#3f70b5"
            d="M16 17h2v1h1v-1h1v-1h1v-1h1v-1h2v1h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h-2v-1h-1v-1h-1v-1h-1v1h-1v1h-1v1h-2v-1h1v-1h1v-1h1v-2h-1v-1h-1z"
          />
          {/* Crisp darker blue highlight at X intersection */}
          <rect x="18" y="18" width="2" height="2" fill="#2b528c" />
        </g>
      ) : name === 'info' ? (
        <g {...common}>
          <path fill="#7777aa" d="M8.5 1.5h16l6 6v17l-6 6h-16l-7-6v-17z" />
          <path fill="#d6d6ef" d="M9.5 2.5h14l6 6v15l-6 6h-14l-7-6v-15z" />
          <path stroke="#fff" fill="none" d="M9 4h14M4 9v13" />
          <path
            fill="#333399"
            stroke="none"
            d="M14 7h5v4h-5zM12 14h7v10h3v2H11v-2h3v-8h-2z"
          />
        </g>
      ) : (
        <g {...common}>
          <path fill="#aaa" d="M6.5 2.5h14l6 6v23h-20z" />
          <path
            fill={name === 'notes' ? '#fffbd7' : '#fff'}
            d="M5.5 1.5h14l6 6v23h-20z"
          />
          <path fill="#ddd" d="M19.5 1.5v6h6" />
          <path
            stroke={name === 'notes' ? '#eeebc9' : '#eee'}
            d="M7 3v25M8 29h15"
          />
          {name === 'image' ? (
            <>
              <path fill="#acb4d5" d="M8.5 11.5h14v13h-14z" />
              <path stroke="none" fill="#eee7bc" d="M18 13h3v3h-3z" />
              <path stroke="none" fill="#666699" d="M9 22l4-6 5 6 4-4v6H9z" />
              <path stroke="#aaa" d="M9 27h11" />
            </>
          ) : (
            <>
              <path
                stroke={name === 'notes' ? '#aaa882' : '#999'}
                d="M9 11h12M9 14h12M9 17h12M9 20h12M9 23h8"
              />
              {name === 'notes' && (
                <>
                  <path
                    fill="#d2af5c"
                    d="M23.5 13.5l3-1 3 3-1 3-10 10-4 1 1-4z"
                  />
                  <path stroke="#fff0af" d="M16 26l10-10" />
                  <path fill="#555" d="M14.5 29.5l1-4 3 3z" />
                </>
              )}
            </>
          )}
        </g>
      )}
    </svg>
  );
}

export function Button({
  primary = false,
  className = '',
  children,
  onPointerDown,
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={`p9-button ${primary ? 'p9-default' : ''} ${className}`}
      {...props}
      onPointerDown={(event) => {
        // Safari does not focus buttons on pointer activation. Modal openers must
        // have a stable focus target before their click handler opens the dialog.
        if (event.button === 0)
          event.currentTarget.focus({ preventScroll: true });
        onPointerDown?.(event);
      }}
      onClick={(event) => {
        // WebKit's intervening native mousedown can undo pointerdown focus.
        // Reaffirm it at activation, before application code opens a modal/menu.
        event.currentTarget.focus({ preventScroll: true });
        onClick?.(event);
      }}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  className = '',
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  const generated = useId();
  const inputId = id || generated;
  const input = (
    <input id={inputId} className={`p9-field ${className}`} {...props} />
  );
  return label ? (
    <label className="p9-field-label" htmlFor={inputId}>
      {label}
      {input}
    </label>
  ) : (
    input
  );
}

export function Checkbox({
  children,
  label,
  className = '',
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: ReactNode;
}) {
  return (
    <label className={`p9-checkbox ${className}`}>
      <input type="checkbox" {...props} />
      <span>{label ?? children}</span>
    </label>
  );
}

export function Radio({
  children,
  label,
  className = '',
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: ReactNode;
}) {
  return (
    <label className={`p9-radio ${className}`}>
      <input type="radio" {...props} />
      <span>{label ?? children}</span>
    </label>
  );
}

export function Progress({
  label,
  id,
  className = '',
  ...props
}: ProgressHTMLAttributes<HTMLProgressElement> & { label: ReactNode }) {
  const generated = useId();
  const progressId = id || generated;
  return (
    <label className="p9-progress-label" htmlFor={progressId}>
      <span>{label}</span>
      <progress
        id={progressId}
        className={`p9-progress ${className}`}
        {...props}
      />
    </label>
  );
}

export function Tabs({
  tabs,
  value,
  onChange,
  children,
  label = 'Tabs',
}: {
  tabs: {
    id: string;
    label: string;
    content?: ReactNode;
    disabled?: boolean;
  }[];
  value: string;
  onChange: (id: string) => void;
  children?: ReactNode;
  label?: string;
}) {
  const prefix = useId();
  return (
    <div className="p9-tabs">
      <div
        role="tablist"
        aria-label={label}
        className="p9-tab-list"
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
            return;
          event.preventDefault();
          const available = tabs.filter((tab) => !tab.disabled);
          const current = available.findIndex((tab) => tab.id === value);
          const index =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? available.length - 1
                : (current +
                    (event.key === 'ArrowRight' ? 1 : -1) +
                    available.length) %
                  available.length;
          const next = available[index];
          if (next) {
            onChange(next.id);
            document.getElementById(`${prefix}-${next.id}`)?.focus();
          }
        }}
      >
        {tabs.map((tab) => (
          <button
            type="button"
            id={`${prefix}-${tab.id}`}
            key={tab.id}
            role="tab"
            disabled={tab.disabled}
            aria-selected={tab.id === value}
            aria-controls={`${prefix}-panel`}
            tabIndex={tab.id === value ? 0 : -1}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              onChange(tab.id);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        id={`${prefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${prefix}-${value}`}
        className="p9-tab-panel"
      >
        {tabs.find((tab) => tab.id === value)?.content ?? children}
      </div>
    </div>
  );
}

export function StatusBar({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="status" className={`p9-status ${className}`}>
      {children}
    </div>
  );
}
