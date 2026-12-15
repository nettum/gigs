'use client';

import { useMemo } from 'react';
import { GigType } from '@/types';
import { groupByNight } from '@/lib/grouping';
import Gig from './Gig';
import NightHeading from './NightHeading';

type Props = {
  gigs: GigType[];
  hasMore: boolean;
  sentinel: (node: HTMLElement | null) => void;
  activeSlug?: string;
  onActivate: (gig: GigType) => void;
  onDeactivate: () => void;
};

export default function GigList({
  gigs,
  hasMore,
  sentinel,
  activeSlug,
  onActivate,
  onDeactivate,
}: Props) {
  const nights = useMemo(() => groupByNight(gigs), [gigs]);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 md:px-8">
      {nights.map((night) => {
        const multipleVenues = new Set(night.gigs.map((gig) => gig.venue.name)).size > 1;

        return (
          <section key={night.date} className="mb-7">
            <div className="mb-1">
              <NightHeading night={night} />
            </div>
            {night.gigs.map((gig) => (
              <Gig
                key={gig.slug}
                gig={gig}
                isActive={activeSlug === gig.slug}
                showVenue={multipleVenues}
                onActivate={onActivate}
                onDeactivate={onDeactivate}
              />
            ))}
          </section>
        );
      })}
      {hasMore && <div ref={sentinel} aria-hidden="true" className="h-px" />}
    </div>
  );
}
