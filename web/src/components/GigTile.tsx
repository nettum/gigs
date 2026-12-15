'use client';

import { memo } from 'react';
import Link from 'next/link';
import { GigType } from '@/types';
import { thumbSrcSet, thumbUrl } from '@/lib/image';
import { markInternalNav } from '@/lib/nav';

type Props = {
  gig: GigType;
  meta: string;
};

export default memo(function GigTile({ gig, meta }: Props) {
  return (
    <Link
      href={`/gig/${gig.slug}`}
      onClick={markInternalNav}
      className="group relative block aspect-square w-full overflow-hidden rounded-md bg-raise
        [content-visibility:auto] cursor-horns
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      {gig.concertImage ? (
        /* Sanity's CDN already resizes and negotiates format, so next/image would only add a
           second proxy hop (and Vercel optimisation cost) for no gain. */
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbUrl(gig, 480)}
          srcSet={thumbSrcSet(gig)}
          sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, (max-width: 1535px) 25vw, 16vw"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition duration-500 ease-out
            group-hover:scale-105 group-hover:brightness-110"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs text-ink/40">
          no photo
        </span>
      )}

      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-shade/95 via-shade/55 to-transparent"
      />

      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-2.5">
        <span className="line-clamp-2 text-sm font-medium leading-tight text-ink group-hover:text-accent">
          {gig.title}
        </span>
        <span className="truncate text-[11px] text-ink/55">{meta}</span>
      </span>
    </Link>
  );
});
