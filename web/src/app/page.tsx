import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { getAllGigs } from '@/sanity/queries';

import Homepage from './homepage';

export const revalidate = 300;

export default async function Page() {
  const gigs = await getAllGigs();
  /* Read here, not in the browser, so the first paint is already the right view.
     A localStorage read happens after the HTML lands, which means a visible switch. */
  const view = (await cookies()).get('view')?.value === 'list' ? 'list' : 'grid';

  return (
    <Suspense>
      <Homepage gigs={gigs} initialView={view} />
    </Suspense>
  );
}
