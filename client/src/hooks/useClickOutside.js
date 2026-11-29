import { useEffect } from 'react';

/** Calls handler when a pointer down happens outside every given ref. */
export function useClickOutside(refs, handler, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    const list = Array.isArray(refs) ? refs : [refs];
    const onDown = (event) => {
      if (list.some((r) => r.current && r.current.contains(event.target))) return;
      handler(event);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [refs, handler, enabled]);
}
