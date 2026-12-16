'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { GigType, ViewMode } from '@/types';
import { gigYear } from '@/lib/filters';
import GigGrid from './GigGrid';
import GigList from './GigList';
import GigImageOverlay from './GigImageOverlay';
import YearRail, { YearMark } from './YearRail';
import { useIncremental } from './useIncremental';

type GigsProps = {
  gigs: GigType[];
  view: ViewMode;
  cacheKey: string;
};

export default function Gigs({ gigs, view, cacheKey }: GigsProps) {
  const [hovered, setHovered] = useState<GigType | null>(null);
  const deactivateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const step = view === 'grid' ? 60 : 50;
  /* The view is no longer in the URL, so it has to go into the chunk key by hand —
     the two views count in different units and must not inherit each other's limit. */
  const { visible, hasMore, sentinel, reveal } = useIncremental(gigs, step, `${view}${cacheKey}`);

  const handleActivate = useCallback((gig: GigType) => {
    if (deactivateTimer.current) clearTimeout(deactivateTimer.current);
    setHovered(gig);
  }, []);

  const handleDeactivate = useCallback(() => {
    deactivateTimer.current = setTimeout(() => setHovered(null), 50);
  }, []);

  const marks = useMemo<YearMark[]>(() => {
    const seen = new Set<string>();
    const out: YearMark[] = [];
    gigs.forEach((gig, index) => {
      const year = gigYear(gig);
      if (seen.has(year)) return;
      seen.add(year);
      out.push({ year, index, date: gig.concertDate.slice(0, 10) });
    });
    return out;
  }, [gigs]);

  const handleJump = useCallback(
    (mark: YearMark) => {
      reveal(mark.index);

      /* Rows above the target are content-visibility placeholders until they render, so the
         first scroll lands short and everything shifts underneath. Re-aim each frame until
         the heading actually settles at the top. */
      let tries = 0;
      const settle = () => {
        const node = document.getElementById(`n-${mark.date}`);
        if (!node) {
          if (tries++ < 20) requestAnimationFrame(settle);
          return;
        }
        const before = node.getBoundingClientRect().top;
        node.scrollIntoView({ block: 'start' });
        if (Math.abs(before) > 4 && tries++ < 20) requestAnimationFrame(settle);
      };
      requestAnimationFrame(settle);
    },
    [reveal]
  );

  /* The grid already shows every photo; the backdrop is the list's own trick. */
  const previewGig = view === 'list' ? hovered : null;

  return (
    <>
      <GigImageOverlay gig={previewGig} />
      <YearRail marks={marks} onJump={handleJump} />
      <main className={`pt-4 ${previewGig ? '[&_.gig-item]:opacity-25' : ''}`}>
        {view === 'grid' ? (
          <GigGrid gigs={visible} hasMore={hasMore} sentinel={sentinel} />
        ) : (
          <GigList
            gigs={visible}
            hasMore={hasMore}
            sentinel={sentinel}
            activeSlug={hovered?.slug}
            onActivate={handleActivate}
            onDeactivate={handleDeactivate}
          />
        )}
      </main>
    </>
  );
}
