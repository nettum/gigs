import { GigDetailType, GigLinkType, GigType } from '@/types';
import client from './client';

const allGigsQuery = `
*[_type == "gig" && concertDate <= now()]|order(concertDate desc) {
  title,
  "slug": slug.current,
  concertImage,
  concertDate,
  "venue": {
    "name": venue->name,
    "slug": venue->slug.current,
    "festivalVenue": venue->festivalVenue == true
  },
  "event": coalesce(
    event->{ "name": name, "slug": slug.current }, null
  ),
  "artists": coalesce(
    artist[]->{ "name": name, "slug": slug.current }, []
  )
}
`;

export async function getAllGigs() {
  /* The wall renders per request now (it reads the view cookie), so the gigs themselves
     have to stay in the data cache or every visit would refetch all 1400. */
  const data = await client.fetch<GigType[]>(allGigsQuery, {}, {
    next: { revalidate: 300 },
  });
  return data;
}

const gigProjection = `
  title,
  "slug": slug.current,
  concertImage,
  concertDate,
  "venue": {
    "name": venue->name,
    "slug": venue->slug.current,
    "festivalVenue": venue->festivalVenue == true
  },
  "event": coalesce(event->{ "name": name, "slug": slug.current }, null),
  "artists": coalesce(artist[]->{ "name": name, "slug": slug.current }, [])
`;

const gigBySlugQuery = `
*[_type == "gig" && slug.current == $slug && concertDate <= now()][0]{
  ${gigProjection},
  "artistSlugs": coalesce(artist[]->slug.current, []),
  "day": string::split(concertDate, "T")[0]
}
`;

const relatedQuery = `
{
  "prev": *[_type == "gig" && concertDate < $date && concertDate <= now()]
    |order(concertDate desc)[0]{ "title": title, "slug": slug.current },
  "next": *[_type == "gig" && concertDate > $date && concertDate <= now()]
    |order(concertDate asc)[0]{ "title": title, "slug": slug.current },
  "sameNight": *[
    _type == "gig" && concertDate <= now() &&
    string::split(concertDate, "T")[0] == $day && slug.current != $slug
  ]|order(concertDate asc){ ${gigProjection} },
  "alsoSeen": *[
    _type == "gig" && concertDate <= now() && slug.current != $slug &&
    count((artist[]->slug.current)[@ in $artistSlugs]) > 0
  ]|order(concertDate desc){ ${gigProjection} }
}
`;

export async function getGigBySlug(slug: string): Promise<GigDetailType | null> {
  const gig = await client.fetch<
    (GigType & { artistSlugs: string[]; day: string }) | null
  >(gigBySlugQuery, { slug });

  if (!gig) return null;

  const related = await client.fetch<{
    prev: GigLinkType | null;
    next: GigLinkType | null;
    sameNight: GigType[];
    alsoSeen: GigType[];
  }>(relatedQuery, {
    slug,
    day: gig.day,
    date: gig.concertDate,
    artistSlugs: gig.artistSlugs,
  });

  return { ...gig, ...related };
}
