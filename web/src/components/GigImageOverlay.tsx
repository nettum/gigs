'use client';

import { useState } from 'react';
import { GigType } from '@/types';
import { fullUrl, mobileUrl, thumbUrl } from '@/lib/image';

type Props = {
  gig: GigType | null;
};

type LayerState = {
  bottom: GigType | null;
  top: GigType | null;
  topKey: number;
};

type Urls = {
  /** The grid already fetched this one, so it paints on the same frame as the click. */
  thumb: string | null;
  desktop: string | null;
  mobile: string | null;
  bgPosition: string;
};

function buildUrls(gig: GigType | null): Urls {
  if (!gig?.concertImage) return { thumb: null, desktop: null, mobile: null, bgPosition: 'center' };
  const { hotspot } = gig.concertImage;
  return {
    thumb: thumbUrl(gig, 480),
    desktop: fullUrl(gig),
    mobile: mobileUrl(gig),
    bgPosition: hotspot ? `${hotspot.x * 100}% ${hotspot.y * 100}%` : 'center',
  };
}

function Layer({ urls, animate }: { urls: Urls; animate: boolean }) {
  if (!urls.desktop && !urls.mobile) return null;
  const fade = animate ? 'animate-fadeIn' : '';

  return (
    <>
      <div className={`absolute inset-0 md:hidden ${fade}`}>
        {urls.thumb && (
          <div
            style={{ backgroundImage: `url(${urls.thumb})` }}
            className="absolute inset-0 bg-cover bg-center blur-2xl scale-110"
          />
        )}
        <div
          style={{ backgroundImage: `url(${urls.mobile})` }}
          className="absolute inset-0 bg-cover bg-center"
        />
      </div>

      <div className={`hidden md:block absolute inset-0 ${fade}`}>
        {/* Blurred to oblivion anyway, so the small cached crop is indistinguishable
            from the full-size one — and it is already in the browser cache. */}
        <div
          style={{ backgroundImage: `url(${urls.thumb})`, backgroundPosition: urls.bgPosition }}
          className="absolute inset-0 bg-cover blur-3xl scale-110 brightness-[0.6]"
        />
        <div
          style={{ backgroundImage: `url(${urls.desktop})` }}
          className="absolute inset-0 bg-contain bg-center bg-no-repeat drop-shadow-2xl"
        />
      </div>
    </>
  );
}

export default function GigImageOverlay({ gig }: Props) {
  const [layer, setLayer] = useState<LayerState>({ bottom: null, top: null, topKey: 0 });
  const [prevGig, setPrevGig] = useState<GigType | null>(null);

  if (gig !== prevGig) {
    setPrevGig(gig);
    if (gig) {
      setLayer((prev) => ({ bottom: prev.top, top: gig, topKey: prev.topKey + 1 }));
    }
  }

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden
        transition-opacity duration-200 ease-in-out ${gig ? 'opacity-100' : 'opacity-0'}`}>
      <Layer urls={buildUrls(layer.bottom)} animate={false} />
      <div key={layer.topKey} className="absolute inset-0">
        <Layer urls={buildUrls(layer.top)} animate />
      </div>
    </div>
  );
}
