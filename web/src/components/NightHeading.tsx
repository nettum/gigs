import { Night } from '@/lib/grouping';

export default function NightHeading({ night }: { night: Night }) {
  return (
    <h2
      id={`n-${night.date}`}
      className="flex flex-wrap items-baseline gap-x-2 scroll-mt-28 text-[11px] uppercase tracking-wider text-ink/45">
      <span className="text-ink/80">{night.dateLabel}</span>
      <span aria-hidden="true">·</span>
      <span>{night.placeLabel}</span>
      <span aria-hidden="true">·</span>
      <span>
        {night.gigs.length} {night.gigs.length === 1 ? 'band' : 'bands'}
      </span>
    </h2>
  );
}
