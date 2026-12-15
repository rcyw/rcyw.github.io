import { useEffect, useRef, useState } from 'react';
import { PixelIcon, type AppWindowProps } from '../../platinum';
import type { Project, ProjectGroup } from './projects';
import './cofy.css';

export const COFY_URL = 'https://github.com/cofy-x';

function ProjectRow({ repo, title, description, href, Icon }: Project) {
  return (
    <li>
      <a
        className="cofy-link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon />
        <span>
          <strong>
            {title} <span className="app-external-arrow" aria-hidden="true" />
          </strong>
          <span className="cofy-description">{description}</span>
        </span>
      </a>
      <a
        className="p9-button cofy-source"
        aria-label={`Source for ${title}`}
        href={`${COFY_URL}/${repo}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Source
      </a>
    </li>
  );
}

export function CofyApp({ desktop, window: win }: AppWindowProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const active = desktop.activeWindowId === win.id && !win.shaded;
  const [groups, setGroups] = useState<ProjectGroup[] | null>();

  // Keep the growing catalog and its pixel art out of the desktop bundle.
  useEffect(() => {
    import('./projects').then(
      ({ projectGroups }) => setGroups(projectGroups),
      () => setGroups(null),
    );
  }, []);

  useEffect(() => {
    // The heading stays visible while loading and when the list is scrolled.
    const frame = heading.current?.closest('.p9-window');
    if (active && !frame?.contains(document.activeElement)) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [active]);

  return (
    <div className="cofy-app">
      <header className="cofy-banner app-starfield">
        <PixelIcon name="cofy-x" size={64} />
        <div>
          <h2 ref={heading} tabIndex={-1}>
            cofy-x
          </h2>
          <p>Open-source tools and experiments by Wayne.</p>
        </div>
        <a
          href={COFY_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="cofy-x on GitHub"
        >
          GitHub
          <span className="app-external-arrow" aria-hidden="true" />
        </a>
      </header>
      <div className="cofy-projects">
        {groups === undefined && (
          <div className="app-pad" role="status">
            Loading projects…
          </div>
        )}
        {groups === null && (
          <div className="app-pad" role="status">
            Projects couldn’t load. Use the GitHub link above to browse them.
          </div>
        )}
        {groups?.map((group) => (
          <details key={group.title} open>
            <summary>
              {group.title}
              <span>{group.projects.length}</span>
            </summary>
            <ul aria-label={group.title}>
              {group.projects.map((project) => (
                <ProjectRow key={project.repo} {...project} />
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
