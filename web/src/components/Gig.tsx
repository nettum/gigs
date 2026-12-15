'use client';

import { memo } from 'react';
import Link from 'next/link';
import { Anton } from 'next/font/google';
import { GigType } from '@/types';
import { markInternalNav } from '@/lib/nav';

const anton = Anton({ weight: '400', subsets: ['latin'] });

type Props = {
  gig: GigType;
  isActive: boolean;
  showVenue: boolean;
  onActivate: (gig: GigType) => void;
  onDeactivate: () => void;
};

const timeFormat = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' });

export default memo(function Gig({ gig, isActive, showVenue, onActivate, onDeactivate }: Props) {
  return (
    <Link
      href={`/gig/${gig.slug}`}
      onClick={markInternalNav}
      onMouseEnter={() => onActivate(gig)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(gig)}
      onBlur={onDeactivate}
      className={`gig-item group flex items-baseline gap-3 border-b border-ink/10 px-1 py-2
        cursor-horns select-none transition-opacity duration-300 ease-out
        [content-visibility:auto] [contain-intrinsic-size:auto_56px]
        ${isActive ? '!opacity-100' : ''}`}>
      <span className="w-11 shrink-0 text-xs tabular-nums text-ink/45">
        {timeFormat.format(new Date(gig.concertDate))}
      </span>

      <span
        className={`min-w-0 flex-1 truncate text-2xl leading-tight transition-colors md:text-4xl
          ${anton.className} ${isActive ? 'text-accent' : 'group-hover:text-accent'}`}>
        {gig.title}
      </span>

      {showVenue && (
        <span className="hidden shrink-0 truncate text-xs text-ink/45 sm:block sm:max-w-[14rem]">
          {gig.venue.name}
        </span>
      )}
    </Link>
  );
});
