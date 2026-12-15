import { GigType } from '@/types';

export type Night = {
  date: string;
  dateLabel: string;
  placeLabel: string;
  gigs: GigType[];
};

const dateFormatter = new Intl.DateTimeFormat('nb-NO', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function placeLabel(gigs: GigType[]) {
  const events = new Set(gigs.map((gig) => gig.event?.name).filter(Boolean));
  const venues = new Set(gigs.map((gig) => gig.venue.name));

  if (events.size === 1 && gigs.every((gig) => gig.event)) {
    return [...events][0] as string;
  }
  if (venues.size === 1) return [...venues][0];
  return `${venues.size} venues`;
}

/** Gigs are already date-descending; keep that order and just bucket them. */
export function groupByNight(gigs: GigType[]): Night[] {
  const nights: Night[] = [];
  let current: Night | null = null;

  for (const gig of gigs) {
    const date = gig.concertDate.slice(0, 10);
    if (!current || current.date !== date) {
      current = { date, dateLabel: dateFormatter.format(new Date(gig.concertDate)), placeLabel: '', gigs: [] };
      nights.push(current);
    }
    current.gigs.push(gig);
  }

  for (const night of nights) night.placeLabel = placeLabel(night.gigs);
  return nights;
}
