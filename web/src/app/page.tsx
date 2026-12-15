import { Suspense } from 'react';
import { getAllGigs } from '@/sanity/queries';

import Homepage from './homepage';

export const revalidate = 300;

export default async function Page() {
  const gigs = await getAllGigs();

  return (
    <Suspense>
      <Homepage gigs={gigs} />
    </Suspense>
  );
}
