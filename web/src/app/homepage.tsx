'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import Gigs from '@/components/Gigs';
import FilterBar from '@/components/FilterBar';
import CommandPalette from '@/components/CommandPalette';

import {
  EMPTY_FILTERS,
  FacetKey,
  Filters,
  applyFilters,
  buildFacets,
  chipsFor,
  facetCounts,
  parseFilters,
  parseView,
  removeValue,
  serializeFilters,
  summarise,
  toggleValue,
} from '@/lib/filters';
import { GigType, ViewMode } from '@/types';

type HomePageProps = {
  gigs: GigType[];
};

export default function Homepage({ gigs: allGigs }: HomePageProps) {
  const searchParams = useSearchParams();
  const paramString = searchParams.toString();

  const urlFilters = useMemo(() => parseFilters(new URLSearchParams(paramString)), [paramString]);
  const urlView = useMemo(() => parseView(new URLSearchParams(paramString)), [paramString]);
  const urlString = useMemo(() => serializeFilters(urlFilters, urlView), [urlFilters, urlView]);

  const [filters, setFilters] = useState<Filters>(urlFilters);
  const [view, setView] = useState<ViewMode>(urlView);
  const [seenUrl, setSeenUrl] = useState(urlString);
  const [paletteOpen, setPaletteOpen] = useState(false);

  /* Back/forward changed the URL under us — adopt it (React's "adjust state on prop change"). */
  if (urlString !== seenUrl) {
    setSeenUrl(urlString);
    setFilters(urlFilters);
    setView(urlView);
  }

  const commit = useCallback((next: Filters, nextView: ViewMode) => {
    const url = serializeFilters(next, nextView);
    setFilters(next);
    setView(nextView);
    setSeenUrl(url);
    window.history.pushState(null, '', url);
  }, []);

  const facets = useMemo(() => buildFacets(allGigs), [allGigs]);
  const counts = useMemo(() => facetCounts(allGigs, filters), [allGigs, filters]);
  const filteredGigs = useMemo(() => applyFilters(allGigs, filters), [allGigs, filters]);
  const chips = useMemo(() => chipsFor(filters, facets), [filters, facets]);
  const summary = useMemo(() => summarise(filteredGigs), [filteredGigs]);

  /* Re-rendering hundreds of rows is the slow part, so let the bar, the chips and the
     palette update straight away and let the list catch up a frame later. */
  const visibleGigs = useDeferredValue(filteredGigs);
  const stale = visibleGigs !== filteredGigs;

  const handleToggleFacet = useCallback(
    (key: FacetKey, value: string) => commit(toggleValue(filters, key, value), view),
    [commit, filters, view]
  );

  const handleRemoveChip = useCallback(
    (key: FacetKey, value: string) => commit(removeValue(filters, key, value), view),
    [commit, filters, view]
  );

  const handleSubmitQuery = useCallback(
    (value: string) => commit({ ...filters, q: value }, view),
    [commit, filters, view]
  );

  const handleClearQuery = useCallback(
    () => commit({ ...filters, q: '' }, view),
    [commit, filters, view]
  );
  const handleClearAll = useCallback(() => commit(EMPTY_FILTERS, view), [commit, view]);
  const handleSetView = useCallback(
    (next: ViewMode) => commit(filters, next),
    [commit, filters]
  );
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      } else if (!typing && event.key === '/') {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative min-h-lvh w-full overflow-x-clip text-ink">
      <FilterBar
        chips={chips}
        query={filters.q}
        counts={summary}
        onRemoveChip={handleRemoveChip}
        onClearQuery={handleClearQuery}
        onClearAll={handleClearAll}
        onOpenPalette={() => setPaletteOpen(true)}
        view={view}
        onSetView={handleSetView}
      />

      {visibleGigs.length === 0 ? (
        <p className="px-4 py-24 text-center text-ink/50">
          No gigs match those filters.
        </p>
      ) : (
        <div className={stale ? 'opacity-60 transition-opacity duration-150' : ''}>
          <Gigs gigs={visibleGigs} view={view} cacheKey={urlString} />
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        facets={facets}
        counts={counts}
        filters={filters}
        onClose={closePalette}
        onToggleFacet={handleToggleFacet}
        onSubmitQuery={handleSubmitQuery}
      />
    </div>
  );
}
