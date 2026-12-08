import { useEffect, useState } from 'react';
import { Button, StatusBar } from '../platinum';
import type { AppWindowProps } from '../platinum';
import {
  baseName,
  homeFs,
  normalizeHomePath,
  parentHomePath,
  toGuestPath,
  useHomeFsVersion,
} from '../fs/homeFs';
import { MarkdownView } from './MarkdownView';
import './notes.css';

export function NotesApp({ desktop, window: win }: AppWindowProps) {
  const fsVersion = useHomeFsVersion();
  const filePath = normalizeHomePath(win.params.path || '/README.md');
  const isMarkdown = filePath.toLowerCase().endsWith('.md');
  const exists = homeFs.isFile(filePath);
  const diskText = exists ? homeFs.readText(filePath) : '';

  const [mode, setMode] = useState<'preview' | 'edit'>(() =>
    isMarkdown ? 'preview' : 'edit',
  );
  const [draft, setDraft] = useState(diskText);
  const [savedSnapshot, setSavedSnapshot] = useState(diskText);
  const [status, setStatus] = useState(
    isMarkdown ? 'Markdown preview · /home/wayne' : 'Saved to /home/wayne',
  );

  const dirty = draft !== savedSnapshot;
  const externallyChanged = diskText !== savedSnapshot;

  // Auto-sync when Linux modifies the file and user has no unsaved local edits.
  useEffect(() => {
    if (!dirty && diskText !== savedSnapshot) {
      setDraft(diskText);
      setSavedSnapshot(diskText);
      setStatus('Updated live from Linux');
    }
  }, [dirty, diskText, fsVersion, savedSnapshot]);

  useEffect(() => {
    const label = `${baseName(filePath)}${dirty ? ' •' : ''} — SimpleText`;
    if (win.title !== label) {
      desktop.setTitle(win.id, label);
    }
  }, [desktop, dirty, filePath, win.id, win.title]);

  function handleSave() {
    homeFs.writeText(filePath, draft);
    setSavedSnapshot(draft);
    setStatus('Saved & synced to Linux');
  }

  function handleReload() {
    setDraft(diskText);
    setSavedSnapshot(diskText);
    setStatus('Reloaded from /home/wayne');
  }

  function toggleMode() {
    if (mode === 'preview') {
      setMode('edit');
      setStatus('Editing Markdown source');
    } else {
      setMode('preview');
      setStatus(dirty ? 'Previewing unsaved changes' : 'Markdown preview');
    }
  }

  return (
    <div className="notes-app">
      <div className="app-toolbar">
        {isMarkdown && (
          <Button onClick={toggleMode}>
            {mode === 'preview' ? 'Edit' : 'Preview'}
          </Button>
        )}
        {(mode === 'edit' || dirty) && (
          <>
            <Button primary disabled={!dirty} onClick={handleSave}>
              Save
            </Button>
            <Button disabled={!dirty} onClick={handleReload}>
              Revert
            </Button>
          </>
        )}
        <Button
          onClick={() =>
            desktop.openApp('finder', { path: parentHomePath(filePath) })
          }
        >
          Reveal in Finder
        </Button>
        <span className="toolbar-spacer" />
        <span className="toolbar-caption">{toGuestPath(filePath)}</span>
      </div>

      {externallyChanged && dirty && (
        <div className="notes-banner" role="status">
          <span>
            This file was modified in Terminal while you were editing.
          </span>
          <Button onClick={handleReload}>Reload from Linux</Button>
        </div>
      )}

      {mode === 'preview' && isMarkdown ? (
        <MarkdownView content={draft} />
      ) : (
        <textarea
          className="notes-editor"
          aria-label={`Editor for ${baseName(filePath)}`}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setStatus('Unsaved changes');
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
              e.preventDefault();
              handleSave();
            }
          }}
        />
      )}

      <StatusBar>
        <span>{status}</span>
        <span>
          {isMarkdown && mode === 'preview'
            ? 'Markdown Preview'
            : `${draft.length} chars`}
        </span>
      </StatusBar>
    </div>
  );
}
