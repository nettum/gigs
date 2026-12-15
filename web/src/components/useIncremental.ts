'use client';

import { useCallback, useEffect, useState } from 'react';

/* How far each view had scrolled, per URL. Module state, not sessionStorage, on purpose:
   it is empty on a cold load so the first client render matches the server exactly, and it
   survives a soft back navigation, which is the case that matters. Without it the page comes
   back one chunk tall and the browser has nothing to restore the scroll position to. */
const limits = new Map<string, number>();

/**
 * Mount a long list a chunk at a time. Rendering 1400 rows at once blocks the main thread
 * for half a second on every filter change; a first screenful costs nothing and the rest
 * arrives before the user can scroll to it.
 */
export function useIncremental<T>(items: T[], step: number, key: string) {
  const [limit, setLimit] = useState(() => Math.min(limits.get(key) ?? step, items.length || step));
  const [sentinel, setSentinel] = useState<HTMLElement | null>(null);
  const [seen, setSeen] = useState(key);

  /* A different filter or view starts over from the first chunk. */
  if (seen !== key) {
    setSeen(key);
    setLimit(Math.min(limits.get(key) ?? step, items.length || step));
  }

  useEffect(() => {
    limits.set(key, limit);
  }, [key, limit]);

  const ref = useCallback((node: HTMLElement | null) => setSentinel(node), []);

  const reveal = useCallback(
    (index: number) => setLimit((current) => Math.max(current, Math.min(index + step, items.length))),
    [step, items.length]
  );

  useEffect(() => {
    if (!sentinel || limit >= items.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLimit((current) => Math.min(current + step, items.length));
        }
      },
      { rootMargin: '1800px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, limit, items.length, step]);

  return { visible: items.slice(0, limit), hasMore: limit < items.length, sentinel: ref, reveal };
}
