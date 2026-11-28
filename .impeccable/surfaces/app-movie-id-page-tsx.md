---
version: 1
slug: "app-movie-id-page-tsx"
primary_target: "app/movie/[id]/page.tsx"
related_targets: ["components/movie/MovieEncyclopedia.tsx"]
---

# Surface: film detail page (`/movie/[id]`)

Mode: Read. Reader arrives with a specific film, wants the full record fast: who made it, when, how long, where to watch, then cast, crew, releases, media.

Constraints: Workers Free 10 ms CPU, so no extra server work per request; light and dark themes; English, Vietnamese and Japanese text must fit.
Failure signs the user named: hard to scan, heavy or slow.

## Direction contract

THESIS: The film page is a listing in a two-ink repertory cinema programme: one standard entry block, a run-in data line, and a timetable of where to watch. It refuses the dark backdrop hero with a floating poster.

OWN-WORLD: Newsprint grey-white ground, black ink, one programme blue that owns the masthead band and every active mark; posters and stills are the only full colour. Archivo condensed caps for titles and labels, Source Serif 4 for running prose. Hairline and 2px black rules, square corners, no shadows, tabular figures everywhere. Dark theme inverts to blue-black ground with paper ink and a lighter blue.

STORY: The reader sees the title, the run-in facts and the synopsis in one glance, checks where to watch, then uses the programme index to jump to cast, crew, releases, media or reviews.

FIRST VIEWPORT: Blue masthead (wordmark, nav, search, theme). Running head with TMDB number, genres, release date and certificate. Title in monumental condensed caps across nine columns; tagline; run-in data line; synopsis at 65ch; where-to-watch timetable. Right three columns: poster, score and votes. Sticky programme index under the masthead marks the current section in blue.

FORM: Repertory Programme, position 7 of 7 on the ordered list, assigned by the roll. seed:26adc2fb7c990aab. Raises: two inks only; rank by span not size; one module for every surface; tabular figures; titles as monumental type.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
