'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FACET_KEYS,
  FACET_LABELS,
  FacetKey,
  FacetOption,
  Facets,
  Filters,
} from '@/lib/filters';
import SearchIcon from '@/components/icons/SearchIcon';
import XIcon from '@/components/icons/XIcon';

type Props = {
  open: boolean;
  facets: Facets;
  counts: Record<FacetKey, Map<string, number>>;
  filters: Filters;
  resultCount: number;
  onClose: () => void;
  onToggleFacet: (key: FacetKey, value: string) => void;
  onSubmitQuery: (value: string) => void;
};

type Row =
  | { kind: 'query'; term: string }
  | { kind: 'facet'; option: FacetOption; count: number; active: boolean };

const PER_GROUP = 6;
const PER_GROUP_IDLE = 5;

const nf = new Intl.NumberFormat('nb-NO');

/** 3 = prefix, 2 = word start, 1 = substring, 0.5 = subsequence, 0 = no match. */
function score(label: string, term: string) {
  const haystack = label.toLowerCase();
  const index = haystack.indexOf(term);
  if (index === 0) return 3;
  if (index > 0) return /[a-z0-9æøå]/.test(haystack[index - 1]) ? 1 : 2;

  let cursor = 0;
  for (const char of haystack) {
    if (char === term[cursor]) cursor += 1;
    if (cursor === term.length) return 0.5;
  }
  return 0;
}

export default function CommandPalette({
  open,
  facets,
  counts,
  filters,
  resultCount,
  onClose,
  onToggleFacet,
  onSubmitQuery,
}: Props) {
  const [term, setTerm] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setTerm('');
      setActive(0);
      inputRef.current?.focus();
    }
  }, [open]);

  const groups = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return FACET_KEYS.map((key) => {
      const selected = new Set(filters[key]);
      const limit = needle ? PER_GROUP : key === 'year' ? 99 : PER_GROUP_IDLE;

      const scored = facets[key]
        .map((option) => {
          const count = counts[key].get(option.value) ?? 0;
          const isActive = selected.has(option.value);
          const relevance = needle ? score(option.label, needle) : 1;
          return { option, count, active: isActive, relevance };
        })
        .filter((row) => row.relevance > 0 && (row.count > 0 || row.active))
        .sort(
          (a, b) =>
            Number(b.active) - Number(a.active) ||
            b.relevance - a.relevance ||
            Number(a.option.deprioritise ?? false) - Number(b.option.deprioritise ?? false) ||
            b.count - a.count ||
            a.option.label.localeCompare(b.option.label, 'nb')
        )
        .slice(0, limit);

      return { key, rows: scored };
    }).filter((group) => group.rows.length > 0);
  }, [facets, counts, filters, term]);

  const rows = useMemo(() => {
    const flat: Row[] = [];
    if (term.trim()) flat.push({ kind: 'query', term: term.trim() });
    for (const group of groups) {
      for (const row of group.rows) {
        flat.push({ kind: 'facet', option: row.option, count: row.count, active: row.active });
      }
    }
    return flat;
  }, [groups, term]);

  useEffect(() => {
    setActive((current) => (current >= rows.length ? 0 : current));
  }, [rows.length]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [active, rows.length]);

  const run = useCallback(
    (row: Row | undefined) => {
      if (!row) return;
      if (row.kind === 'query') {
        onSubmitQuery(row.term);
        onClose();
        return;
      }
      onToggleFacet(row.option.key, row.option.value);
      setTerm('');
      setActive(0);
      /* A mouse pick leaves focus on the option button, where the input's key handler
         never fires — put it back so esc and the arrows keep working. Not on touch:
         there, refocusing throws the on-screen keyboard back over the list the user
         is picking from. The keyboard returns when they tap the field again. */
      if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
    },
    [onClose, onSubmitQuery, onToggleFacet]
  );

  useEffect(() => {
    if (!open) return;
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [open, onClose]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive((current) => (rows.length ? (current + 1) % rows.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive((current) => (rows.length ? (current - 1 + rows.length) % rows.length : 0));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        run(rows[active]);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    },
    [active, onClose, rows, run]
  );

  if (!open) return null;

  let cursor = term.trim() ? 1 : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-shade/80 p-0 sm:p-6 sm:pt-[12vh]"
      onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search and filter gigs"
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col overflow-hidden border-ink/20 bg-ground
          sm:h-auto sm:max-h-[70vh] sm:rounded-xl sm:border sm:shadow-2xl">
        <div className="flex items-center gap-3 border-b border-ink/15 px-4 py-3">
          <span className="text-ink/50">
            <SearchIcon />
          </span>
          <input
            ref={inputRef}
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setActive(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Band, venue, festival or year"
            aria-label="Search bands, venues, festivals and years"
            className="w-full bg-transparent text-base text-ink outline-none placeholder:text-ink/35"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="-mr-2 shrink-0 p-2 text-ink/50 transition-colors hover:text-accent">
            <XIcon />
          </button>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain py-2">
          {rows.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-ink/45">
              Nothing matches &ldquo;{term}&rdquo;
            </p>
          )}

          {term.trim() && (
            <Option
              index={0}
              active={active === 0}
              onHover={setActive}
              onSelect={() => run(rows[0])}
              label={`Search all gigs for “${term.trim()}”`}
              kindLabel="free text"
            />
          )}

          {groups.map((group) => (
            <div key={group.key} className="mt-1">
              <p className="px-4 pb-1 pt-2 text-[11px] uppercase tracking-wider text-ink/40">
                {FACET_LABELS[group.key]}
              </p>
              {group.rows.map((row) => {
                const index = cursor++;
                return (
                  <Option
                    key={`${group.key}-${row.option.value}`}
                    index={index}
                    active={active === index}
                    selected={row.active}
                    onHover={setActive}
                    onSelect={() => run(rows[index])}
                    label={row.option.label}
                    count={row.count}
                  />
                );
              })}
            </div>
          ))}
        </div>

        {/* Filters apply as they are picked, so the button only dismisses the panel.
            It is the way back to the wall on a phone, where there is no esc key and
            the panel covers the backdrop — and it reads the same on every screen. */}
        <div className="flex items-center gap-4 border-t border-ink/15 p-3">
          <div className="hidden items-center gap-4 text-[11px] text-ink/40 sm:flex">
            <span>↑↓ navigate</span>
            <span>↵ toggle</span>
            <span>esc close</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-medium text-on-accent
              transition-opacity hover:opacity-90 sm:ml-auto sm:w-auto sm:py-2">
            {resultCount === 0
              ? 'Back to the wall'
              : `Show ${nf.format(resultCount)} ${resultCount === 1 ? 'gig' : 'gigs'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

type OptionProps = {
  index: number;
  active: boolean;
  selected?: boolean;
  label: string;
  count?: number;
  kindLabel?: string;
  onHover: (index: number) => void;
  onSelect: () => void;
};

function Option({
  index,
  active,
  selected,
  label,
  count,
  kindLabel,
  onHover,
  onSelect,
}: OptionProps) {
  return (
    <button
      type="button"
      data-active={active}
      onMouseMove={() => onHover(index)}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors
        ${active ? 'bg-accent/15 text-accent' : 'text-ink/85'}`}>
      <span
        aria-hidden="true"
        className={`w-3 shrink-0 text-xs ${selected ? 'text-accent' : 'text-transparent'}`}>
        ✓
      </span>
      <span className="truncate">{label}</span>
      {kindLabel && <span className="shrink-0 text-xs text-ink/35">{kindLabel}</span>}
      <span className="flex-1" />
      {count !== undefined && (
        <span className="shrink-0 text-xs tabular-nums text-ink/40">{count}</span>
      )}
    </button>
  );
}
