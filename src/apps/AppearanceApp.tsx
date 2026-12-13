import { useState } from 'react';
import { Button, Checkbox, PixelIcon, StatusBar } from '../platinum';
import type { AppWindowProps } from '../platinum';
import { useReducedMotion } from '../platinum/twilight/Twilight';
import { desktopBridge } from '../kernel/desktopBridge';
import {
  preferencesStore,
  usePreferences,
  WALLPAPERS,
  type WallpaperId,
} from '../state/preferences';
import './appearance.css';

export function AppearanceApp({ desktop }: AppWindowProps) {
  const prefs = usePreferences();
  const reducedMotion = useReducedMotion();
  const [status, setStatus] = useState('Changes are saved to this browser.');

  function pickWallpaper(wallpaper: WallpaperId) {
    preferencesStore.update({ wallpaper });
    setStatus(`Wallpaper set to ${wallpaper}.`);
  }

  async function handleFactoryReset() {
    const res = await desktop.dialog({
      title: 'Factory Reset Desktop',
      message:
        'Restore /home/wayne files, Linux persistent disk, desktop wallpaper, and window layout to their original defaults?',
      buttons: [
        { label: 'Cancel', value: 'cancel', cancel: true },
        { label: 'Reset Everything', value: 'reset', default: true },
      ],
    });
    if (!res || res.button !== 'reset') return;
    desktopBridge.factoryReset();
    setStatus('Restored to factory defaults.');
  }

  return (
    <div className="settings-app">
      <div className="app-pad">
        <div className="panel-heading">
          <PixelIcon name="appearance" />
          <div>
            <strong>Desktop Appearance</strong>
            <p>
              Choose a wallpaper or type <code>wallpaper ls</code> in Terminal.
            </p>
          </div>
        </div>

        <fieldset>
          <legend>Desktop Pictures &amp; Patterns</legend>
          <div className="wallpaper-options">
            {WALLPAPERS.map((item) => (
              <button
                key={item.id}
                aria-pressed={prefs.wallpaper === item.id}
                className="wallpaper-swatch"
                onClick={() => pickWallpaper(item.id)}
              >
                <span className={`swatch-preview p9-wallpaper-${item.id}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Desktop Options</legend>
          <Checkbox
            label={
              reducedMotion
                ? 'Animate Twilight (Reduce Motion)'
                : 'Animate Twilight'
            }
            checked={prefs.animateTwilight && !reducedMotion}
            disabled={reducedMotion}
            onChange={(e) => {
              const animateTwilight = e.target.checked;
              preferencesStore.update({ animateTwilight });
              setStatus(
                animateTwilight
                  ? 'Twilight animation enabled.'
                  : 'Twilight animation turned off.',
              );
            }}
          />
          <Checkbox
            label="Snap icons to the grid"
            checked={prefs.iconSnap}
            onChange={(e) => {
              preferencesStore.update({ iconSnap: e.target.checked });
              setStatus('Icon grid preference saved.');
            }}
          />
          <Checkbox
            label="Expand the Control Strip"
            checked={prefs.controlStrip}
            onChange={(e) => {
              preferencesStore.update({ controlStrip: e.target.checked });
              setStatus('Control Strip preference saved.');
            }}
          />
          <div className="app-actions">
            <Button onClick={() => desktop.arrangeIcons()}>
              Clean Up Desktop
            </Button>
            <Button onClick={() => void handleFactoryReset()}>
              Factory Reset Desktop…
            </Button>
          </div>
        </fieldset>
      </div>
      <StatusBar>{status}</StatusBar>
    </div>
  );
}
