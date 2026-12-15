'use client';

import { memo } from 'react';
import Link from 'next/link';
import { Chip, FacetKey } from '@/lib/filters';
import { ViewMode } from '@/types';
import SearchIcon from '@/components/icons/SearchIcon';
import XIcon from '@/components/icons/XIcon';
import ListIcon from '@/components/icons/ListIcon';
import GridIcon from '@/components/icons/GridIcon';

type Props = {
  chips: Chip[];
  query: string;
  counts: { gigs: number; nights: number; bands: number };
  onRemoveChip: (key: FacetKey, value: string) => void;
  onClearQuery: () => void;
  onClearAll: () => void;
  onOpenPalette: () => void;
  view: ViewMode;
  onSetView: (view: ViewMode) => void;
};

const nf = new Intl.NumberFormat('nb-NO');

const plural = (n: number, one: string, many: string) => `${nf.format(n)} ${n === 1 ? one : many}`;

export default memo(function FilterBar({
  chips,
  query,
  counts,
  onRemoveChip,
  onClearQuery,
  onClearAll,
  onOpenPalette,
  view,
  onSetView,
}: Props) {
  const hasFilters = chips.length > 0 || !!query;

  return (
    <header
      className="sticky top-0 z-30 pb-5
        bg-[linear-gradient(to_bottom,rgb(var(--ground))_0%,rgb(var(--ground))_62%,rgb(var(--ground)/0.55)_82%,transparent_100%)]">
      <div className="flex items-center gap-3 px-4 py-3 md:px-8">
        <p className="text-sm tabular-nums">
          <span className="font-medium text-accent">{plural(counts.gigs, 'gig', 'gigs')}</span>
          <span className="hidden text-ink/55 sm:inline">
            {' · '}
            {plural(counts.nights, 'night', 'nights')}
            {' · '}
            {plural(counts.bands, 'band', 'bands')}
          </span>
        </p>

        <div className="flex-1" />

        <Link
          href="/stats"
          className="rounded-md border border-ink/30 px-2.5 py-1.5 text-sm text-ink/70
            transition-colors hover:border-accent hover:text-accent">
          Stats
        </Link>

        <div
          role="group"
          aria-label="View"
          className="flex overflow-hidden rounded-md border border-ink/30">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === 'grid'}
            onClick={() => onSetView('grid')}
            className={`px-2 py-1.5 transition-colors ${
              view === 'grid' ? 'bg-accent text-on-accent' : 'text-ink/60 hover:text-accent'
            }`}>
            <GridIcon />
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === 'list'}
            onClick={() => onSetView('list')}
            className={`px-2 py-1.5 transition-colors ${
              view === 'list' ? 'bg-accent text-on-accent' : 'text-ink/60 hover:text-accent'
            }`}>
            <ListIcon />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search or filter"
          className="flex items-center gap-2 rounded-md border border-ink/30 px-2.5 py-1.5 text-sm
            text-ink/70 transition-colors hover:border-accent hover:text-accent">
          <SearchIcon />
          <span className="hidden sm:inline">Search or filter</span>
          <kbd className="hidden rounded border border-ink/25 px-1.5 py-0.5 text-[11px] md:inline">
            ⌘K
          </kbd>
        </button>
      </div>

      {hasFilters && (
        <div className="flex flex-wrap items-center gap-2 px-4 md:px-8">
          {query && (
            <button
              type="button"
              onClick={onClearQuery}
              className="group flex items-center gap-1.5 rounded-md bg-accent px-2 py-1 text-xs text-on-accent
                transition-opacity hover:opacity-80">
              <span className="opacity-60">search</span>
              <span className="font-medium">&ldquo;{query}&rdquo;</span>
              <span aria-hidden="true" className="scale-75">
                <XIcon />
              </span>
              <span className="sr-only">Clear search</span>
            </button>
          )}

          {chips.map((chip) => (
            <button
              key={`${chip.key}-${chip.value}`}
              type="button"
              onClick={() => onRemoveChip(chip.key, chip.value)}
              className="group flex items-center gap-1.5 rounded-md bg-accent px-2 py-1 text-xs text-on-accent
                transition-opacity hover:opacity-80">
              <span className="opacity-60">{chip.key}</span>
              <span className="font-medium">{chip.label}</span>
              <span aria-hidden="true" className="scale-75">
                <XIcon />
              </span>
              <span className="sr-only">Remove filter {chip.label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={onClearAll}
            className="rounded-md border border-ink/30 px-2 py-1 text-xs text-ink/70
              transition-colors hover:border-accent hover:text-accent">
            Clear all
          </button>
        </div>
      )}
    </header>
  );
});
