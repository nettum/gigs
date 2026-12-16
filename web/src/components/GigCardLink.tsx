import Link from 'next/link';
import { GigType } from '@/types';
import { thumbUrl } from '@/lib/image';

const dateFormat = new Intl.DateTimeFormat('nb-NO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export default function GigCardLink({ gig, showDate = true }: { gig: GigType; showDate?: boolean }) {
  return (
    <Link
      href={`/gig/${gig.slug}`}
      replace
      className="group flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-accent/10">
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-raise">
        {gig.concertImage && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={thumbUrl(gig, 96)}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm text-ink group-hover:text-accent">
          {gig.title}
        </span>
        <span className="block truncate text-xs text-ink/50">
          {showDate ? `${dateFormat.format(new Date(gig.concertDate))} · ` : ''}
          {gig.venue.name}
        </span>
      </span>
    </Link>
  );
}
