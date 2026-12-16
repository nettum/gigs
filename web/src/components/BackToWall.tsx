'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { cameFromWall } from '@/lib/nav';

const subscribe = () => () => {};

/**
 * The wall's filters, view and scroll position already live in the previous history entry,
 * so going back restores all of it for free. Gig-to-gig links replace rather than push, so
 * that entry is always exactly one step away. Only a cold-loaded link has nowhere to go
 * back to, and then we send them to the wall instead.
 */
export default function BackToWall() {
  const router = useRouter();
  const canGoBack = useSyncExternalStore(
    subscribe,
    () => cameFromWall(),
    () => false
  );

  const className =
    'rounded-md border border-ink/30 px-2.5 py-1.5 text-sm text-ink/70 transition-colors hover:border-accent hover:text-accent';

  if (!canGoBack) {
    return (
      <Link href="/" className={className}>
        ← All gigs
      </Link>
    );
  }

  return (
    <button type="button" onClick={() => router.back()} className={className}>
      ← Back
    </button>
  );
}
