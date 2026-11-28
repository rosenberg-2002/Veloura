# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people who already know the film or person they are looking for and want to read its full record: cast, crew, release dates, production companies, where to watch, videos and artwork. They arrive with a specific lookup, often from search, and read in depth.

## Product Purpose

Veloura is a movie reference site built on TMDB data. Success means a reader finds the film or person quickly and gets the complete record on one page without hunting across tabs or sites.

## Positioning

Depth first: each film has a single, complete reference page (the site labels it "Complete movie reference"). A pleasant, tasteful browsing experience is the second priority, pursued only where it does not cost depth.

## Operating Context

- Routes: home, discover, genres, productions, people (actor/actress), person detail, movie detail, search with autocomplete.
- Readers move between a film, its cast and crew, and other films by the same people or studios.
- Deployed on Cloudflare Workers Free plan at `veloura-movies.rosenberg-cinema.workers.dev`.

## Capabilities and Constraints

- Stack: vinext (Next.js App Router on Vite) + React 19, deployed with wrangler to Cloudflare Workers.
- All movie data and images come from the TMDB API. The site must show the TMDB attribution ("This product uses the TMDB API but is not endorsed or certified by TMDB").
- Hard CPU budget: Workers Free allows 10 ms CPU per request. Server rendering must stay lean; see `docs/performance-notes.md`.
- Required: light and dark themes with a user toggle.
- Required: interface localized in English, Vietnamese and Japanese. TMDB can return localized titles and overviews per language; untranslated TMDB fields fall back to English.

## Brand Commitments

- Name: Veloura (keep).
- The tagline "Stories worth the dark" is not binding.

## Evidence on Hand

- Live TMDB data: posters, backdrops, profile photos, logos, videos, reviews.
- No user accounts, ratings of our own, testimonials or press. Do not fabricate any.

## Product Principles

1. The full record wins: never hide data a reader came for in order to look cleaner.
2. Fast to the answer: search and the film page headline facts come before atmosphere.
3. Every name is a door: people, studios and films link to their own records.
4. Same quality in three languages: layout must hold for English, Vietnamese diacritics and Japanese text.
5. Cheap to render: designs that need heavy server work per request are out.
