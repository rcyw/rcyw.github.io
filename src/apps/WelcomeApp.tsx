import { Button, PixelIcon } from '../platinum';
import type { AppWindowProps } from '../platinum';
import { useKernelState } from '../kernel/kernelManager';
import deskLamp from '../platinum/desk-lamp.svg';
import { Twilight } from '../platinum/twilight/Twilight';
import { usePreferences } from '../state/preferences';
import './welcome.css';

export function WelcomeApp({ desktop }: AppWindowProps) {
  const kernel = useKernelState();
  const { wallpaper, animateTwilight } = usePreferences();

  const statusText =
    kernel.status === 'running'
      ? `${kernel.distroName} running`
      : kernel.status === 'booting'
        ? kernel.progressLabel
        : kernel.status === 'error' ||
            kernel.status === 'unsupported' ||
            kernel.mobile
          ? 'Lite Shell ready'
          : 'Alpine Linux ready';

  return (
    <div className="welcome-app">
      <div className="welcome-body">
        {wallpaper === 'twilight' && (
          <div className="welcome-picture">
            <Twilight
              animate={animateTwilight}
              onOpenLetter={() => desktop.openApp('letter')}
            />
          </div>
        )}
        <header className="welcome-banner app-starfield">
          <PixelIcon
            name="wayne-cat"
            size={80}
            className="welcome-cat-avatar"
          />
          <div className="welcome-banner-copy">
            <h1>Hi, I’m Wayne.</h1>
            <p>I build open-source tools for people working with AI agents.</p>
            <div className="welcome-links">
              <a
                href={
                  navigator.language.startsWith('zh')
                    ? '/experience/zh/'
                    : '/experience/'
                }
              >
                Experience
              </a>
              <span aria-hidden="true">·</span>
              <a href="https://github.com/rcyw" rel="me">
                @rcyw on GitHub
                <span className="app-external-arrow" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="welcome-planet" aria-hidden="true" />
        </header>

        <div className="welcome-content">
          <section aria-labelledby="projects-heading">
            <h2 className="welcome-section-title" id="projects-heading">
              Projects
            </h2>
            <div className="project-list">
              <a className="project-row" href="https://me.rcyw.fun/desk/">
                <img
                  className="project-thumb"
                  src={deskLamp}
                  width={40}
                  height={40}
                  alt=""
                />
                <span className="project-row-text">
                  <strong>Wayne’s Desk</strong>
                  <span className="project-description">
                    Essays, notes &amp; daily AI briefs.
                  </span>
                </span>
                <span className="app-external-arrow" aria-hidden="true" />
              </a>
              <button
                type="button"
                className="project-row"
                onClick={() => desktop.openApp('cofy-x')}
              >
                <PixelIcon name="cofy-x" size={40} />
                <span className="project-row-text">
                  <strong>cofy-x</strong>
                  <span className="project-description">
                    Open-source tools and interactive experiments.
                  </span>
                </span>
                <span className="project-chevron" aria-hidden="true" />
              </button>
            </div>
          </section>

          <fieldset className="welcome-group">
            <legend>On This Computer</legend>
            <div className="welcome-dock">
              <button
                className="welcome-dock-item"
                onClick={() => desktop.openApp('terminal')}
              >
                <PixelIcon name="terminal" />
                Terminal
              </button>
              <button
                className="welcome-dock-item"
                onClick={() => desktop.openApp('finder', { path: '/' })}
              >
                <PixelIcon name="disk" />
                Wayne HD
              </button>
              <button
                className="welcome-dock-item"
                onClick={() => desktop.openApp('appearance')}
              >
                <PixelIcon name="appearance" />
                Appearance
              </button>
              <button
                className="welcome-dock-item"
                aria-label="About This Computer"
                onClick={() => desktop.openApp('about')}
              >
                <PixelIcon name="info" />
                About
              </button>
            </div>
          </fieldset>
        </div>
      </div>

      <div className="app-toolbar welcome-footer">
        <span className="welcome-status" role="status">
          <span className={`kernel-dot ${kernel.status}`} aria-hidden="true" />
          {statusText}
        </span>
        <div className="app-actions">
          <Button
            onClick={() => desktop.openApp('notes', { path: '/README.md' })}
          >
            README
          </Button>
          <Button primary onClick={() => desktop.openApp('terminal')}>
            Open Terminal
          </Button>
        </div>
      </div>
    </div>
  );
}
