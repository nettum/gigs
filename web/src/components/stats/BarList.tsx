import Link from 'next/link';
import { Tally } from '@/lib/stats';

type Props = {
  title: string;
  rows: Tally[];
  unit?: string;
  /** Narrow bars for dense series like months and weekdays. */
  compact?: boolean;
};

const nf = new Intl.NumberFormat('nb-NO');

export default function BarList({ title, rows, unit = 'gigs', compact = false }: Props) {
  const max = Math.max(1, ...rows.map((row) => row.value));

  return (
    <section className="rounded-xl border border-ink/12 bg-ground/40 p-5">
      <h2 className="mb-4 text-xs uppercase tracking-wider text-ink/45">{title}</h2>
      <ul className="flex flex-col gap-1.5">
        {rows.map((row) => {
          const width = `${Math.max(1.5, (row.value / max) * 100)}%`;
          const label = (
            <>
              <span className={`relative z-10 truncate ${compact ? 'w-10 shrink-0' : 'flex-1'}`}>
                {row.label}
              </span>
              <span className="relative z-10 shrink-0 tabular-nums text-ink/55">
                {nf.format(row.value)}
              </span>
            </>
          );

          return (
            <li key={row.label} className="relative">
              <span
                aria-hidden="true"
                style={{ width }}
                className="absolute inset-y-0 left-0 rounded bg-accent/20"
              />
              {row.href ? (
                <Link
                  href={row.href}
                  title={`${row.label}: ${nf.format(row.value)} ${unit}`}
                  className="relative flex items-center gap-3 rounded px-2 py-1.5 text-sm
                    transition-colors hover:bg-accent/15 hover:text-accent">
                  {label}
                </Link>
              ) : (
                <div className="relative flex items-center gap-3 px-2 py-1.5 text-sm">{label}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
