export type ArtistType = {
  name: string;
  slug: string;
};

export type VenueType = {
  name: string;
  slug: string;
  festivalVenue?: boolean;
};

export type EventType = {
  name: string;
  slug: string;
  startDate: Date;
  endDate: Date;
};

type ImageType = {
  _type: string;
  asset: {
    _ref: string;
    _type: string;
  };
  hotspot?: {
    x: number;
    y: number;
    height: number;
    width: number;
  };
  crop?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
};

export type GigType = {
  artists: ArtistType[];
  title: string;
  slug: string;
  concertImage: ImageType;
  concertDate: string;
  venue: VenueType;
  event: EventType | null;
};

export type FilterType = 'artist' | 'venue' | 'event' | 'year' | 'search' | 'none';

export type ViewMode = 'list' | 'grid';

export type GigLinkType = { title: string; slug: string };

export type GigDetailType = GigType & {
  prev: GigLinkType | null;
  next: GigLinkType | null;
  sameNight: GigType[];
  alsoSeen: GigType[];
};
