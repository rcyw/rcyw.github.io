import { useEffect, useState } from 'react';
import { Button, type AppWindowProps } from '../../platinum';
import Letter from './Letter';
import letterUrl from './letter.txt?url&no-inline';

export function LetterWindow({ desktop, window: win }: AppWindowProps) {
  // A failed dynamic import can stay cached even after reconnecting.
  const [text, setText] = useState<string | null>();
  useEffect(() => {
    if (text !== undefined) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch(letterUrl, { signal })
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText);
        return response.text();
      })
      .then((body) => {
        if (!signal.aborted) setText(body.trim() || null);
      })
      .catch(() => {
        if (!signal.aborted) setText(null);
      });
    return () => controller.abort();
  }, [text]);

  if (text === undefined) {
    return (
      <div className="app-pad" role="status">
        Opening letter…
      </div>
    );
  }
  if (text === null) {
    return (
      <div className="app-pad">
        <p role="alert">
          The letter couldn’t be opened. Check your connection and try again.
        </p>
        <Button onClick={() => setText(undefined)}>Try Again</Button>
      </div>
    );
  }
  return (
    <Letter
      text={text}
      active={desktop.activeWindowId === win.id && !win.shaded}
    />
  );
}
