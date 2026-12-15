import { GigType, ViewMode } from '@/types';

export type FacetKey = 'year' | 'event' | 'venue' | 'artist';

export const FACET_KEYS: FacetKey[] = ['year', 'event', 'venue', 'artist'];

export const FACET_LABELS: Record<FacetKey, string> = {
  year: 'Year',
  event: 'Event',
  venue: 'Venue',
  artist: 'Artist',
};

export type Filters = Record<FacetKey, string[]> & { q: string };

export const EMPTY_FILTERS: Filters = { year: [], event: [], venue: [], artist: [], q: '' };

export type FacetOption = {
  key: FacetKey;
  value: string;
  label: string;
  total: number;
  deprioritise?: boolean;
};

export type Facets = Record<FacetKey, FacetOption[]>;

export type Chip = { key: FacetKey; value: string; label: string };

export function gigYear(gig: GigType) {
  return gig.concertDate.slice(0, 4);
}

/* ---------- url ---------- */

export function parseFilters(params: URLSearchParams): Filters {
  const next: Filters = { ...EMPTY_FILTERS, q: params.get('q')?.trim() ?? '' };
  for (const key of FACET_KEYS) {
    next[key] = params.getAll(key).flatMap((raw) => raw.split(',')).filter(Boolean);
  }
  return next;
}

export function parseView(params: URLSearchParams): ViewMode {
  return params.get('view') === 'grid' ? 'grid' : 'list';
}

export function serializeFilters(filters: Filters, view: ViewMode = 'list'): string {
  const params = new URLSearchParams();
  for (const key of FACET_KEYS) {
    for (const value of filters[key]) params.append(key, value);
  }
  if (filters.q) params.set('q', filters.q);
  if (view === 'grid') params.set('view', 'grid');
  const query = params.toString();
  return query ? `/?${query}` : '/';
}

export function isEmpty(filters: Filters) {
  return !filters.q && FACET_KEYS.every((key) => filters[key].length === 0);
}

export function toggleValue(filters: Filters, key: FacetKey, value: string): Filters {
  const current = filters[key];
  return {
    ...filters,
    [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
  };
}

export function removeValue(filters: Filters, key: FacetKey, value: string): Filters {
  return { ...filters, [key]: filters[key].filter((v) => v !== value) };
}

/* ---------- matching ---------- */

function matchesFacet(gig: GigType, key: FacetKey, values: string[]) {
  if (values.length === 0) return true;
  switch (key) {
    case 'year':
      return values.includes(gigYear(gig));
    case 'event':
      return !!gig.event && values.includes(gig.event.slug);
    case 'venue':
      return values.includes(gig.venue.slug);
    case 'artist':
      return gig.artists.some((artist) => values.includes(artist.slug));
  }
}

function matchesQuery(gig: GigType, q: string) {
  if (!q) return true;
  const term = q.toLowerCase();
  return (
    gig.title.toLowerCase().includes(term) ||
    gig.venue.name.toLowerCase().includes(term) ||
    (gig.event?.name.toLowerCase().includes(term) ?? false) ||
    gig.artists.some((artist) => artist.name.toLowerCase().includes(term))
  );
}

/** Gigs matching every facet except `skip` — the basis for that facet's counts. */
function matchesAllBut(gig: GigType, filters: Filters, skip?: FacetKey) {
  if (!matchesQuery(gig, filters.q)) return false;
  return FACET_KEYS.every((key) => key === skip || matchesFacet(gig, key, filters[key]));
}

export function applyFilters(gigs: GigType[], filters: Filters) {
  return gigs.filter((gig) => matchesAllBut(gig, filters));
}

/* ---------- facets ---------- */

export function buildFacets(gigs: GigType[]): Facets {
  const years = new Map<string, FacetOption>();
  const events = new Map<string, FacetOption>();
  const venues = new Map<string, FacetOption>();
  const artists = new Map<string, FacetOption>();

  const bump = (
    map: Map<string, FacetOption>,
    key: FacetKey,
    value: string,
    label: string,
    deprioritise?: boolean
  ) => {
    const existing = map.get(value);
    if (existing) existing.total += 1;
    else map.set(value, { key, value, label, total: 1, deprioritise });
  };

  for (const gig of gigs) {
    bump(years, 'year', gigYear(gig), gigYear(gig));
    if (gig.event) bump(events, 'event', gig.event.slug, gig.event.name);
    bump(venues, 'venue', gig.venue.slug, gig.venue.name, gig.venue.festivalVenue);
    for (const artist of gig.artists) bump(artists, 'artist', artist.slug, artist.name);
  }

  const byLabel = (a: FacetOption, b: FacetOption) => a.label.localeCompare(b.label, 'nb');

  return {
    year: [...years.values()].sort((a, b) => b.label.localeCompare(a.label)),
    event: [...events.values()].sort((a, b) => b.total - a.total || byLabel(a, b)),
    venue: [...venues.values()].sort((a, b) => b.total - a.total || byLabel(a, b)),
    artist: [...artists.values()].sort((a, b) => b.total - a.total || byLabel(a, b)),
  };
}

/** How many gigs each facet value would yield, given the *other* active filters. */
export function facetCounts(gigs: GigType[], filters: Filters): Record<FacetKey, Map<string, number>> {
  const counts: Record<FacetKey, Map<string, number>> = {
    year: new Map(),
    event: new Map(),
    venue: new Map(),
    artist: new Map(),
  };

  const add = (map: Map<string, number>, value: string) =>
    map.set(value, (map.get(value) ?? 0) + 1);

  for (const gig of gigs) {
    if (matchesAllBut(gig, filters, 'year')) add(counts.year, gigYear(gig));
    if (gig.event && matchesAllBut(gig, filters, 'event')) add(counts.event, gig.event.slug);
    if (matchesAllBut(gig, filters, 'venue')) add(counts.venue, gig.venue.slug);
    if (matchesAllBut(gig, filters, 'artist')) {
      for (const artist of gig.artists) add(counts.artist, artist.slug);
    }
  }

  return counts;
}

export function chipsFor(filters: Filters, facets: Facets): Chip[] {
  const chips: Chip[] = [];
  for (const key of FACET_KEYS) {
    for (const value of filters[key]) {
      const label = facets[key].find((option) => option.value === value)?.label ?? value;
      chips.push({ key, value, label });
    }
  }
  return chips;
}

/* ---------- summary ---------- */

export function summarise(gigs: GigType[]) {
  const nights = new Set<string>();
  const bands = new Set<string>();
  for (const gig of gigs) {
    nights.add(gig.concertDate.slice(0, 10));
    for (const artist of gig.artists) bands.add(artist.slug);
  }
  return { gigs: gigs.length, nights: nights.size, bands: bands.size };
}
