import { GigType } from '@/types';
import { gigYear } from './filters';

export type Tally = { label: string; value: number; href?: string };

export type Stats = {
  totals: {
    gigs: number;
    nights: number;
    bands: number;
    venues: number;
    events: number;
    bandsPerNight: string;
    firstYear: string;
    lastYear: string;
  };
  perYear: Tally[];
  topBands: Tally[];
  topVenues: Tally[];
  topEvents: Tally[];
  perWeekday: Tally[];
  perMonth: Tally[];
  newBandsPerYear: Tally[];
  loyalty: { onceOnly: number; repeat: number };
  busiestNight: { date: string; label: string; count: number; place: string } | null;
  longestStreak: { days: number; from: string; to: string } | null;
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const nightFormatter = new Intl.DateTimeFormat('nb-NO', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function topN(
  counts: Map<string, { label: string; value: number; slug: string }>,
  key: string,
  n: number
): Tally[] {
  return [...counts.values()]
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'nb'))
    .slice(0, n)
    .map(({ label, value, slug }) => ({ label, value, href: `/?${key}=${encodeURIComponent(slug)}` }));
}

export function computeStats(gigs: GigType[]): Stats {
  const bandCounts = new Map<string, { label: string; value: number; slug: string }>();
  const venueCounts = new Map<string, { label: string; value: number; slug: string }>();
  const eventCounts = new Map<string, { label: string; value: number; slug: string }>();
  const yearCounts = new Map<string, number>();
  const weekdayCounts = new Array(7).fill(0);
  const monthCounts = new Array(12).fill(0);
  const nightCounts = new Map<string, GigType[]>();
  const bandFirstYear = new Map<string, string>();

  const bump = (
    map: Map<string, { label: string; value: number; slug: string }>,
    slug: string,
    label: string
  ) => {
    const existing = map.get(slug);
    if (existing) existing.value += 1;
    else map.set(slug, { label, value: 1, slug });
  };

  for (const gig of gigs) {
    const year = gigYear(gig);
    const date = gig.concertDate.slice(0, 10);
    const when = new Date(gig.concertDate);

    yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
    weekdayCounts[(when.getDay() + 6) % 7] += 1;
    monthCounts[when.getMonth()] += 1;

    const night = nightCounts.get(date);
    if (night) night.push(gig);
    else nightCounts.set(date, [gig]);

    bump(venueCounts, gig.venue.slug, gig.venue.name);
    if (gig.event) bump(eventCounts, gig.event.slug, gig.event.name);

    for (const artist of gig.artists) {
      bump(bandCounts, artist.slug, artist.name);
      const seen = bandFirstYear.get(artist.slug);
      if (!seen || year < seen) bandFirstYear.set(artist.slug, year);
    }
  }

  const years = [...yearCounts.keys()].sort();

  const newPerYear = new Map<string, number>(years.map((year) => [year, 0]));
  for (const year of bandFirstYear.values()) {
    newPerYear.set(year, (newPerYear.get(year) ?? 0) + 1);
  }

  let onceOnly = 0;
  for (const band of bandCounts.values()) if (band.value === 1) onceOnly += 1;

  let busiestNight: Stats['busiestNight'] = null;
  for (const [date, nightGigs] of nightCounts) {
    if (busiestNight && nightGigs.length <= busiestNight.count) continue;
    const events = new Set(nightGigs.map((gig) => gig.event?.name).filter(Boolean));
    const venues = new Set(nightGigs.map((gig) => gig.venue.name));
    busiestNight = {
      date,
      label: nightFormatter.format(new Date(`${date}T12:00:00Z`)),
      count: nightGigs.length,
      place: events.size === 1 ? ([...events][0] as string) : [...venues].join(', '),
    };
  }

  const sortedNights = [...nightCounts.keys()].sort();
  let longestStreak: Stats['longestStreak'] = null;
  let runStart = sortedNights[0];
  let runLength = sortedNights.length ? 1 : 0;

  const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T12:00:00Z`) / 86_400_000);

  for (let i = 1; i < sortedNights.length; i += 1) {
    const consecutive = dayNumber(sortedNights[i]) - dayNumber(sortedNights[i - 1]) === 1;
    runLength = consecutive ? runLength + 1 : 1;
    if (!consecutive) runStart = sortedNights[i];
    if (!longestStreak || runLength > longestStreak.days) {
      longestStreak = { days: runLength, from: runStart, to: sortedNights[i] };
    }
  }

  return {
    totals: {
      gigs: gigs.length,
      nights: nightCounts.size,
      bands: bandCounts.size,
      venues: venueCounts.size,
      events: eventCounts.size,
      bandsPerNight: nightCounts.size ? (gigs.length / nightCounts.size).toFixed(1) : '0',
      firstYear: years[0] ?? '',
      lastYear: years[years.length - 1] ?? '',
    },
    perYear: years
      .slice()
      .reverse()
      .map((year) => ({ label: year, value: yearCounts.get(year) ?? 0, href: `/?year=${year}` })),
    topBands: topN(bandCounts, 'artist', 12),
    topVenues: topN(venueCounts, 'venue', 12),
    topEvents: topN(eventCounts, 'event', 12),
    perWeekday: WEEKDAYS.map((label, index) => ({ label, value: weekdayCounts[index] })),
    perMonth: MONTHS.map((label, index) => ({ label, value: monthCounts[index] })),
    newBandsPerYear: years
      .slice()
      .reverse()
      .map((year) => ({ label: year, value: newPerYear.get(year) ?? 0 })),
    loyalty: { onceOnly, repeat: bandCounts.size - onceOnly },
    busiestNight,
    longestStreak,
  };
}
