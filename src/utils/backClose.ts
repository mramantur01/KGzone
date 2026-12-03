import { useEffect, useRef } from 'react';

/**
 * The phone's «Назад» button (Android) closes the window on top instead of leaving the page.
 * Uses the browser's CloseWatcher, which does not touch the history; where it is missing
 * (iPhone, which has no such button) nothing changes.
 */
export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const Watcher = (window as any).CloseWatcher;
    if (!open || !Watcher) return;
    let watcher: any;
    try { watcher = new Watcher(); } catch { return; }
    watcher.onclose = () => latest.current();
    return () => watcher.destroy();
  }, [open]);
}
