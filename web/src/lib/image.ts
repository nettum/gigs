import imageUrlBuilder from '@sanity/image-url';
import client from '@/sanity/client';
import { GigType } from '@/types';

const builder = imageUrlBuilder(client);

/* Building a Sanity URL is cheap, but a thousand tiles x five widths each is not, and the
   same gigs get re-rendered on every filter change and view switch. Cache per asset. */
const cache = new Map<string, string>();

function assetRef(gig: GigType) {
  return gig.concertImage?.asset?._ref ?? gig.slug;
}

function cached(key: string, build: () => string) {
  const hit = cache.get(key);
  if (hit) return hit;
  const url = build();
  cache.set(key, url);
  return url;
}

/** Square, hotspot-aware thumbnail. Sanity does the cropping and format negotiation. */
export function thumbUrl(gig: GigType, size: number) {
  return cached(`t:${assetRef(gig)}:${size}`, () =>
    builder.image(gig.concertImage).width(size).height(size).fit('crop').auto('format').quality(72).url()
  );
}

export function thumbSrcSet(gig: GigType) {
  return cached(`s:${assetRef(gig)}`, () =>
    [320, 480, 640, 900].map((size) => `${thumbUrl(gig, size)} ${size}w`).join(', ')
  );
}

export function fullUrl(gig: GigType) {
  return cached(`f:${assetRef(gig)}`, () =>
    builder.image(gig.concertImage).width(1920).auto('format').url()
  );
}

export function mobileUrl(gig: GigType) {
  return cached(`m:${assetRef(gig)}`, () =>
    builder.image(gig.concertImage).width(1080).height(1920).fit('crop').auto('format').url()
  );
}
