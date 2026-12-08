import { Button, PixelIcon } from '../platinum';
import type { AppWindowProps } from '../platinum';
import { useKernelState } from '../kernel/kernelManager';
import './welcome.css';

export function WelcomeApp({ desktop }: AppWindowProps) {
  const kernel = useKernelState();

  const statusText =
    kernel.status === 'running'
      ? `${kernel.distroName} running`
      : kernel.status === 'booting'
        ? kernel.progressLabel
        : kernel.status === 'unsupported'
          ? 'Lite Shell ready'
          : kernel.mobile
            ? 'Lite Shell · Alpine ready'
            : 'Alpine Linux ready';

  return (
    <div className="welcome-app">
      <div className="welcome-banner">
        <div className="pixel-stars" aria-hidden="true" />
        <PixelIcon name="wayne-cat" size={64} className="welcome-cat-avatar" />
        <div className="welcome-banner-copy">
          <div className="welcome-banner-top">
            <h1>Hi, I’m Wayne.</h1>
            <a
              className="welcome-handle-link"
              href="https://github.com/rcyw"
              rel="me"
            >
              @rcyw · GitHub
            </a>
          </div>
          <p>Open-source tools for people working with AI agents.</p>
        </div>
      </div>

      <div className="welcome-body">
        <section aria-labelledby="projects-heading">
          <h2 className="welcome-section-title" id="projects-heading">
            Projects
          </h2>
          <div className="project-list">
            <a className="project-row" href="https://rcyw.github.io/desk/">
              <div className="project-row-text">
                <strong>Wayne’s Desk</strong>
                <p>Writing, daily AI briefs, and notes.</p>
                <span className="project-url">rcyw.github.io/desk/ ↗</span>
              </div>
              <img
                className="project-thumb"
                src="/desk-lamp.png"
                width={678}
                height={220}
                alt="Desk lamp illustration for Wayne’s Desk"
              />
            </a>

            <a className="project-row" href="https://github.com/cofy-x">
              <div className="project-row-text">
                <strong>cofy-x</strong>
                <p>Open-source tools for human–agent collaboration.</p>
                <span className="project-url">github.com/cofy-x ↗</span>
              </div>
              <span className="project-icon-badge" aria-hidden="true">
                <PixelIcon name="cofy-x" size={44} />
              </span>
            </a>
          </div>
        </section>

        <fieldset className="welcome-group">
          <legend>On This Computer</legend>
          <div className="welcome-dock">
            <button
              className="welcome-dock-item"
              onClick={() => desktop.openApp('terminal')}
            >
              <PixelIcon name="terminal" size={32} />
              <strong>Terminal</strong>
              <small>Linux</small>
            </button>

            <button
              className="welcome-dock-item"
              onClick={() => desktop.openApp('finder', { path: '/' })}
            >
              <PixelIcon name="disk" size={32} />
              <strong>Wayne HD</strong>
              <small>/home/wayne</small>
            </button>

            <button
              className="welcome-dock-item"
              onClick={() => desktop.openApp('appearance')}
            >
              <PixelIcon name="appearance" size={32} />
              <strong>Appearance</strong>
              <small>Themes</small>
            </button>

            <button
              className="welcome-dock-item"
              aria-label="About This Computer"
              onClick={() => desktop.openApp('about')}
            >
              <PixelIcon name="info" size={32} />
              <strong>About</strong>
              <small>Kernel</small>
            </button>
          </div>
        </fieldset>
      </div>

      <div className="app-toolbar welcome-footer">
        <span className="kernel-pill">
          <span className={`kernel-dot ${kernel.status}`} aria-hidden="true" />
          <span>{statusText}</span>
        </span>
        <div className="app-actions" style={{ marginTop: 0 }}>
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
