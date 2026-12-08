import { useEffect, useRef, useState } from 'react';
import { Button, PixelIcon, StatusBar } from '../platinum';
import type { AppWindowProps } from '../platinum';
import {
  baseName,
  homeFs,
  normalizeHomePath,
  parentHomePath,
  toGuestPath,
  useHomeFsVersion,
  type HomeFsEntry,
} from '../fs/homeFs';
import './finder.css';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function FinderApp({ desktop, window: win }: AppWindowProps) {
  useHomeFsVersion();
  const initialPath = normalizeHomePath(win.params.path || '/');
  const [cwd, setCwd] = useState(initialPath);
  const [viewMode, setViewMode] = useState<'icons' | 'list'>('icons');
  const [showHidden, setShowHidden] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const lastTouchTapRef = useRef<{ path: string; time: number } | null>(null);

  const safeCwd = homeFs.isDir(cwd) ? cwd : '/';
  const entries = homeFs.listEntries(safeCwd, showHidden);
  const lastGuest = homeFs.getLastGuestChange();

  useEffect(() => {
    const title = safeCwd === '/' ? 'Wayne HD' : baseName(safeCwd);
    if (win.title !== title) {
      desktop.setTitle(win.id, title);
    }
  }, [desktop, safeCwd, win.id, win.title]);

  function openEntry(entry: HomeFsEntry) {
    lastTouchTapRef.current = null;
    if (entry.isDir) {
      setCwd(entry.path);
      setSelected(null);
    } else {
      desktop.openApp('notes', { path: entry.path });
    }
  }

  function handleEntryPointerUp(pointerType: string, entry: HomeFsEntry): void {
    if (pointerType !== 'touch') return;
    const now = Date.now();
    const prev = lastTouchTapRef.current;
    if (prev && prev.path === entry.path && now - prev.time < 600) {
      openEntry(entry);
    } else {
      lastTouchTapRef.current = { path: entry.path, time: now };
    }
  }

  async function handleNewFile() {
    const res = await desktop.dialog({
      title: 'New File',
      message: `Create a file inside ${toGuestPath(safeCwd)}:`,
      input: { label: 'File name', value: 'untitled.txt' },
      buttons: [
        { label: 'Cancel', value: 'cancel', cancel: true },
        { label: 'Create', value: 'create', default: true },
      ],
    });
    if (!res || res.button !== 'create') return;
    const clean = res.value.trim().replace(/[\\/]/g, '');
    if (!clean) return;
    const nextPath = safeCwd === '/' ? `/${clean}` : `${safeCwd}/${clean}`;
    homeFs.writeText(nextPath, '');
    setSelected(nextPath);
    desktop.openApp('notes', { path: nextPath });
  }

  async function handleNewFolder() {
    const res = await desktop.dialog({
      title: 'New Folder',
      message: `Create a folder inside ${toGuestPath(safeCwd)}:`,
      input: { label: 'Folder name', value: 'new-folder' },
      buttons: [
        { label: 'Cancel', value: 'cancel', cancel: true },
        { label: 'Create', value: 'create', default: true },
      ],
    });
    if (!res || res.button !== 'create') return;
    const clean = res.value.trim().replace(/[\\/]/g, '');
    if (!clean) return;
    const nextPath = safeCwd === '/' ? `/${clean}` : `${safeCwd}/${clean}`;
    homeFs.mkdir(nextPath);
    setSelected(nextPath);
  }

  async function handleDelete() {
    if (!selected || !homeFs.exists(selected)) return;
    const res = await desktop.dialog({
      title: 'Delete Item',
      message: `Delete "${baseName(selected)}" from ${toGuestPath(safeCwd)}?`,
      buttons: [
        { label: 'Cancel', value: 'cancel', cancel: true },
        { label: 'Delete', value: 'delete', default: true },
      ],
    });
    if (!res || res.button !== 'delete') return;
    homeFs.remove(selected, true);
    setSelected(null);
  }

  return (
    <div className="finder-app">
      <div className="app-toolbar">
        <Button
          disabled={safeCwd === '/'}
          onClick={() => {
            setCwd(parentHomePath(safeCwd));
            setSelected(null);
          }}
        >
          Up
        </Button>
        <Button onClick={() => void handleNewFile()}>New File</Button>
        <Button onClick={() => void handleNewFolder()}>New Folder</Button>
        <Button disabled={!selected} onClick={() => void handleDelete()}>
          Delete
        </Button>
        <span className="toolbar-spacer" />
        <Button onClick={() => setShowHidden((v) => !v)}>
          {showHidden ? 'Hide Dotfiles' : 'Show Hidden'}
        </Button>
        <Button
          onClick={() => setViewMode((m) => (m === 'icons' ? 'list' : 'icons'))}
        >
          {viewMode === 'icons' ? 'List View' : 'Icon View'}
        </Button>
      </div>

      <div className="finder-summary">
        <span className="finder-path">{toGuestPath(safeCwd)}</span>
        <span>
          {entries.length} {entries.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      <div
        className={`finder-body ${viewMode}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
      >
        {viewMode === 'list' && entries.length > 0 && (
          <div className="finder-list-head" aria-hidden="true">
            <span>Name</span>
            <span>Size</span>
            <span>Kind</span>
          </div>
        )}

        {entries.length === 0 ? (
          <div className="empty-folder">
            <PixelIcon name="folder" size={32} />
            <p>This folder is empty.</p>
          </div>
        ) : (
          entries.map((entry) => {
            const isSelected = selected === entry.path;
            const iconName = entry.isDir
              ? 'folder'
              : entry.name.endsWith('.md') || entry.name.endsWith('.txt')
                ? 'document'
                : 'notes';

            if (viewMode === 'list') {
              return (
                <button
                  key={entry.path}
                  className={`finder-entry ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelected(entry.path)}
                  onPointerUp={(e) =>
                    handleEntryPointerUp(e.pointerType, entry)
                  }
                  onDoubleClick={() => openEntry(entry)}
                >
                  <span className="finder-entry-name">
                    <PixelIcon name={iconName} size={16} />
                    <span className="finder-entry-label">{entry.name}</span>
                  </span>
                  <span className="finder-entry-meta">
                    {entry.isDir ? '—' : formatBytes(entry.size)}
                  </span>
                  <span className="finder-entry-meta">
                    {entry.isDir ? 'Folder' : 'Document'}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={entry.path}
                className={`finder-entry ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelected(entry.path)}
                onPointerUp={(e) => handleEntryPointerUp(e.pointerType, entry)}
                onDoubleClick={() => openEntry(entry)}
              >
                <PixelIcon name={iconName} size={32} />
                <span className="finder-entry-label">{entry.name}</span>
              </button>
            );
          })
        )}
      </div>

      <StatusBar>
        <span>
          {lastGuest
            ? `Synced with Linux: ${lastGuest.type} ${toGuestPath(lastGuest.path)}`
            : 'Mounted at /home/wayne in Alpine Linux'}
        </span>
        <button
          className="quick-cmd-chip"
          onClick={() => desktop.openApp('terminal')}
        >
          Open Terminal
        </button>
      </StatusBar>
    </div>
  );
}
