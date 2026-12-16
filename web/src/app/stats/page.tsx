import type { Metadata } from 'next';
import Link from 'next/link';

import { getAllGigs } from '@/sanity/queries';
import { computeStats } from '@/lib/stats';
import BarList from '@/components/stats/BarList';
import StatCard from '@/components/stats/StatCard';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Internettum - Gig stats',
  description: 'Numbers behind the gigs I have attended',
};

const nf = new Intl.NumberFormat('nb-NO');

export default async function StatsPage() {
  const gigs = await getAllGigs();
  const stats = computeStats(gigs);
  const { totals, loyalty, busiestNight, longestStreak } = stats;

  const loyaltyTotal = Math.max(1, loyalty.onceOnly + loyalty.repeat);
  const oncePercent = Math.round((loyalty.onceOnly / loyaltyTotal) * 100);

  return (
    <div className="min-h-lvh text-ink">
      <header className="flex items-center gap-4 px-4 py-4 md:px-8">
        <Link
          href="/"
          className="rounded-md border border-ink/30 px-2.5 py-1.5 text-sm text-ink/70
            transition-colors hover:border-accent hover:text-accent">
          ← All gigs
        </Link>
        <h1 className="text-sm uppercase tracking-wider text-ink/45">
          Stats · {totals.firstYear}–{totals.lastYear}
        </h1>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 md:px-8">
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Gigs" value={nf.format(totals.gigs)} hint="individual sets" />
          <StatCard label="Nights" value={nf.format(totals.nights)} hint="times out" />
          <StatCard label="Bands" value={nf.format(totals.bands)} hint="distinct acts" />
          <StatCard label="Venues" value={nf.format(totals.venues)} />
          <StatCard label="Festivals" value={nf.format(totals.events)} />
          <StatCard label="Per night" value={totals.bandsPerNight} hint="bands average" />
        </div>

        {(busiestNight || longestStreak) && (
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            {busiestNight && (
              <div className="rounded-xl border border-ink/12 bg-ground/40 px-4 py-4">
                <p className="text-xs uppercase tracking-wider text-ink/45">Busiest night</p>
                <p className="mt-1 text-xl font-medium text-accent">
                  {busiestNight.count} bands
                </p>
                <p className="mt-0.5 text-sm text-ink/60">
                  {busiestNight.label} · {busiestNight.place}
                </p>
              </div>
            )}
            {longestStreak && (
              <div className="rounded-xl border border-ink/12 bg-ground/40 px-4 py-4">
                <p className="text-xs uppercase tracking-wider text-ink/45">
                  Longest run of nights
                </p>
                <p className="mt-1 text-xl font-medium text-accent">
                  {longestStreak.days} days straight
                </p>
                <p className="mt-0.5 text-sm text-ink/60">
                  {longestStreak.from} → {longestStreak.to}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mb-4 rounded-xl border border-ink/12 bg-ground/40 p-5">
          <h2 className="mb-3 text-xs uppercase tracking-wider text-ink/45">
            One and done, or a regular?
          </h2>
          <div className="flex h-3 overflow-hidden rounded-full bg-raise">
            <div
              style={{ width: `${oncePercent}%` }}
              className="bg-accent/40"
              aria-hidden="true"
            />
            <div className="flex-1 bg-accent" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm text-ink/70">
            <span className="text-accent">{nf.format(loyalty.onceOnly)}</span> bands seen exactly
            once ({oncePercent}%) ·{' '}
            <span className="text-accent">{nf.format(loyalty.repeat)}</span> seen again
          </p>
        </div>

        <div className="grid items-start gap-3 lg:grid-cols-2">
          <BarList title="Gigs per year" rows={stats.perYear} />
          <BarList title="New bands discovered per year" rows={stats.newBandsPerYear} unit="bands" />
          <BarList title="Most seen bands" rows={stats.topBands} />
          <BarList title="Most visited venues" rows={stats.topVenues} />
          <BarList title="Biggest festivals" rows={stats.topEvents} />
          <div className="grid gap-3">
            <BarList title="By weekday" rows={stats.perWeekday} compact />
            <BarList title="By month" rows={stats.perMonth} compact />
          </div>
        </div>
      </main>
    </div>
  );
}
