import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getGigBySlug } from '@/sanity/queries';
import { fullUrl, thumbUrl } from '@/lib/image';
import GigCardLink from '@/components/GigCardLink';
import BackToWall from '@/components/BackToWall';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

const dateFormat = new Intl.DateTimeFormat('nb-NO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const gig = await getGigBySlug(slug);
  if (!gig) return { title: 'Internettum - Gigs' };

  const where = gig.event ? `${gig.event.name} · ${gig.venue.name}` : gig.venue.name;
  const description = `${dateFormat.format(new Date(gig.concertDate))} · ${where}`;

  return {
    title: `${gig.title} - Internettum Gigs`,
    description,
    openGraph: {
      title: gig.title,
      description,
      images: gig.concertImage ? [{ url: thumbUrl(gig, 1200) }] : undefined,
    },
  };
}

export default async function GigPage({ params }: Props) {
  const { slug } = await params;
  const gig = await getGigBySlug(slug);
  if (!gig) notFound();

  const when = new Date(gig.concertDate);

  return (
    <div className="min-h-lvh text-ink">
      <header className="flex items-center gap-2 px-4 py-4 md:px-8">
        <BackToWall />
        <span className="flex-1" />
        {/* Walking the dates replaces the history entry instead of stacking one, so Back
            is always a single step from the wall however many gigs deep you go. The same
            goes for the related gigs further down. */}
        {gig.prev && (
          <Link
            href={`/gig/${gig.prev.slug}`}
            replace
            title={gig.prev.title}
            aria-label={`Earlier gig: ${gig.prev.title}`}
            className="rounded-md border border-ink/30 px-2.5 py-1.5 text-sm text-ink/70 transition-colors hover:border-accent hover:text-accent">
            ←
          </Link>
        )}
        {gig.next && (
          <Link
            href={`/gig/${gig.next.slug}`}
            replace
            title={gig.next.title}
            aria-label={`Later gig: ${gig.next.title}`}
            className="rounded-md border border-ink/30 px-2.5 py-1.5 text-sm text-ink/70 transition-colors hover:border-accent hover:text-accent">
            →
          </Link>
        )}
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-24 md:px-8">
        {gig.concertImage && (
          <div className="relative mb-6 overflow-hidden rounded-xl">
            {/* The wall already loaded this crop, so it paints on the first frame and the
                full-size photo fades in over it rather than onto an empty box. */}
            <div
              style={{ backgroundImage: `url(${thumbUrl(gig, 480)})` }}
              className="absolute inset-0 bg-cover bg-center blur-2xl brightness-[0.5]"
              aria-hidden="true"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fullUrl(gig)}
              alt={gig.title}
              className="relative mx-auto max-h-[70lvh] w-auto max-w-full object-contain"
            />
          </div>
        )}

        <h1 className="text-3xl font-medium md:text-5xl">{gig.title}</h1>

        <p className="mt-2 text-ink/60">
          <span className="capitalize">{dateFormat.format(when)}</span>
          {' · '}
          {timeFormat.format(when)}
        </p>

        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link
            href={`/?venue=${encodeURIComponent(gig.venue.slug)}`}
            className="rounded-md border border-ink/25 px-2.5 py-1 transition-colors hover:border-accent hover:text-accent">
            {gig.venue.name}
          </Link>
          {gig.event && (
            <Link
              href={`/?event=${encodeURIComponent(gig.event.slug)}`}
              className="rounded-md border border-ink/25 px-2.5 py-1 transition-colors hover:border-accent hover:text-accent">
              {gig.event.name}
            </Link>
          )}
          {gig.artists.map((artist) => (
            <Link
              key={artist.slug}
              href={`/?artist=${encodeURIComponent(artist.slug)}`}
              className="rounded-md bg-accent px-2.5 py-1 text-on-accent transition-opacity hover:opacity-80">
              {artist.name}
            </Link>
          ))}
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {gig.sameNight.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs uppercase tracking-wider text-ink/45">
                Also that night
              </h2>
              <div className="flex flex-col">
                {gig.sameNight.map((other) => (
                  <GigCardLink key={other.slug} gig={other} showDate={false} />
                ))}
              </div>
            </section>
          )}

          {gig.alsoSeen.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs uppercase tracking-wider text-ink/45">
                Other times I&rsquo;ve seen them
              </h2>
              <div className="flex flex-col">
                {gig.alsoSeen.map((other) => (
                  <GigCardLink key={other.slug} gig={other} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
