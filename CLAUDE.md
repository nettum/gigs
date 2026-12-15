# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Concert gig tracker — a personal list of attended gigs. Built with Next.js (App Router) + Sanity CMS + Tailwind CSS. Deployed on Vercel.

Scale matters here: ~1400 gigs across ~400 nights, ~1070 artists, ~110 venues, ~60 events, and nearly every gig has a photo. Anything that renders or fetches per-gig has to assume those numbers.

A `gig` is **one set, not one night** — a festival day is many gigs sharing a date. Grouping by night is why the UI reads as it does.

## Monorepo Structure

- `/web` — Next.js 15 frontend (React 19, TypeScript, Tailwind)
- `/studio` — Sanity Studio v5 for content management

## Commands

**Frontend (`/web`):**
```
npm run dev     # dev server
npm run build   # production build
npm run lint    # eslint
```

**Studio (`/studio`):**
```
sanity dev      # studio dev server
sanity build    # build studio
```

## Routes

- `/` — the wall. Server component fetches **all** gigs in one GROQ query, hands them to `homepage.tsx` (client), which filters entirely client-side.
- `/stats` — aggregates computed server-side in `lib/stats.ts`; only the totals reach the browser, never the gig list.
- `/gig/[slug]` — single gig, rendered on demand (`revalidate = 300`). Pre-rendering ~1400 pages would make every build crawl.

## Architecture

### Filtering

`lib/filters.ts` is the single source of truth and is isomorphic — it runs on the server too.

- Filters are **additive**: AND across facets, OR within one. `?year=2026&venue=vaterland&artist=x&q=text`
- The URL is the state. `homepage.tsx` syncs via `window.history.pushState`, and adopts back/forward by comparing the serialised URL during render (never `setState` in an effect — the lint config forbids it).
- Facets are derived from the gigs themselves, not from separate queries, so counts are always right and nothing orphaned appears.
- `facetCounts` counts each facet against the *other* active filters, so options that would yield nothing are hidden.

### Views

`Gigs.tsx` owns hover state and incremental mounting, then renders either:

- `GigList.tsx` — night-grouped text index, ~65px rows. Hovering a row shows its photo full-bleed behind the list (`GigImageOverlay`). This is the list's one trick; the grid does not do it.
- `GigGrid.tsx` — night-grouped photo tiles. Night headings are dropped when the result averages under 1.5 bands per night, otherwise a one-band filter puts a heading above every tile.

`YearRail.tsx` jumps to a year. Jumping must re-aim across several frames: rows above the target are `content-visibility` placeholders and everything shifts as they render.

Clicking any gig navigates to `/gig/[slug]`. There is deliberately **no** intermediate full-screen overlay.

### Performance rules

These are load-bearing. Breaking one makes the site feel broken at this scale.

1. **Never load all images.** Tiles use plain `<img loading="lazy">` with a Sanity `srcSet`, not `next/image` — Sanity's CDN already resizes and negotiates format, so `next/image` only adds a proxy hop and Vercel optimisation cost. The full unfiltered grid must make zero image requests until you scroll.
2. **Mount in chunks.** `useIncremental` renders 60 tiles / 50 rows and grows via an IntersectionObserver sentinel. Rendering everything blocked the main thread for ~500ms on every filter change.
3. **Chunk counts are cached per URL** in module state inside `useIncremental`. Without it, back navigation returns a one-chunk-tall page and the browser has nothing to restore scroll to. Module state, not `sessionStorage`, so a cold load still matches the server render.
4. **`content-visibility: auto`** on rows, tiles and night sections, with a measured `contain-intrinsic-size`. Cut list reflow from 123ms to 32ms.
5. **Sanity URL building is cached** in `lib/image.ts`. Five builder calls per tile across 1400 tiles, repeated on every render, was a real cost.
6. **`useDeferredValue`** on the filtered gigs so the bar, chips and palette respond instantly while the list catches up.

### Navigation

The wall's filters, view and scroll position live in the previous history entry, so **browser back restores all of it for free**. Do not reintroduce `?from=`-style parameters.

`BackToWall.tsx` calls `router.back()`, falling back to a link to `/` when there is no history — detected via the module flag in `lib/nav.ts`, set when a gig is opened from the wall.

### Colour

Six CSS tokens in `globals.css`: `ground`, `shade`, `raise`, `ink`, `accent`, `on-accent`, exposed as Tailwind colours. **Never hardcode `zinc-*` or `amber-*`.** A scheme is six numbers.

Default is `gallery` (neutral ink, amber reserved for the accent). `poster` (the original amber-on-zinc), `mono` and `acid` remain for comparison, switchable with `?theme=` — an inline script in `layout.tsx` applies it before paint. That switcher is temporary scaffolding; drop it once the palette is settled.

### Sanity Content Types

- `gig` — main document (title, slug, concertDate, concertImage, references to artist[], venue, event)
- `artist` — referenced by gig
- `venue` — referenced by gig (`festivalVenue` flags festival stages)
- `event` — optional reference in gig (e.g. festival)

GROQ queries only fetch past gigs (`concertDate <= now()`), ordered by date descending.

`gig.title` is **not** redundant with the artist name — many gigs are special events with their own name ("Oslo Bloodbath: Slug Boys"). Always display it.

## Known open items

- Festival stages now appear in the venue facet; they were previously hidden via `festivalVenue`.
- No year heatmap on `/stats` yet.
- Both views are infinite-scroll rather than full-height documents — the trade-off for constant mount cost.
- Palette is settled only provisionally.
