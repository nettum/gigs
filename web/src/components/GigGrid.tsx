'use client';

import { useMemo } from 'react';
import { GigType } from '@/types';
import { groupByNight } from '@/lib/grouping';
import GigTile from './GigTile';
import NightHeading from './NightHeading';

type Props = {
  gigs: GigType[];
  hasMore: boolean;
  sentinel: (node: HTMLElement | null) => void;
};

const GRID = 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6';

const timeFormat = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' });
const dateFormat = new Intl.DateTimeFormat('nb-NO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export default function GigGrid({ gigs, hasMore, sentinel }: Props) {
  const nights = useMemo(() => groupByNight(gigs), [gigs]);

  /* Night headings earn their space only when nights actually hold several bands —
     filtering to one band otherwise leaves a heading above every single tile. */
  const grouped = gigs.length >= nights.length * 1.5;

  return (
    <div className="px-4 pb-24 md:px-8">
      {grouped ? (
        nights.map((night) => {
          const multipleVenues = new Set(night.gigs.map((gig) => gig.venue.name)).size > 1;

          return (
            <section key={night.date} className="mb-10 [content-visibility:auto] [contain-intrinsic-size:auto_420px]">
              <div className="mb-3">
                <NightHeading night={night} />
              </div>
              <div className={GRID}>
                {night.gigs.map((gig) => (
                  <GigTile
                    key={gig.slug}
                    gig={gig}
                    meta={
                      timeFormat.format(new Date(gig.concertDate)) +
                      (multipleVenues ? ` · ${gig.venue.name}` : '')
                    }
                  />
                ))}
              </div>
            </section>
          );
        })
      ) : (
        <div className={GRID}>
          {gigs.map((gig) => (
            <GigTile
              key={gig.slug}
              gig={gig}
              meta={`${dateFormat.format(new Date(gig.concertDate))} · ${gig.venue.name}`}
            />
          ))}
        </div>
      )}
      {hasMore && <div ref={sentinel} aria-hidden="true" className="h-px" />}
    </div>
  );
}
