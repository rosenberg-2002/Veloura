---
name: Veloura
description: A film reference printed as a two-ink repertory cinema programme.
colors:
  blue-black-ground: "#0d1020"
  blue-black-panel: "#151a2e"
  paper-ink: "#eceee8"
  paper-ink-muted: "#a3a8b6"
  hairline-on-dark: "rgba(236, 238, 232, 0.16)"
  periwinkle-programme-blue: "#8ea0ff"
  newsprint-ground: "#f4f5f2"
  newsprint-panel: "#e8eae5"
  black-ink: "#111214"
  black-ink-muted: "#55585e"
  hairline-on-light: "rgba(17, 18, 20, 0.14)"
  programme-blue: "#1f3fd1"
  spot-blue: "#2645d9"
  spot-blue-deep: "#1b34b3"
  on-spot: "#ffffff"
typography:
  display:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(44px, 6vw, 96px)"
    fontWeight: 900
    lineHeight: 0.84
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 62"
  page-title:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(34px, 4.4vw, 64px)"
    fontWeight: 900
    lineHeight: 0.88
    fontVariation: "'wdth' 62"
  status-title:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(30px, 3.6vw, 52px)"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "0em"
    fontVariation: "'wdth' 62"
  headline:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(26px, 2.6vw, 36px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0em"
    fontVariation: "'wdth' 70"
  headline-compact:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.4vw, 34px)"
    fontWeight: 800
    lineHeight: 0.95
    fontVariation: "'wdth' 70"
  title:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
  data:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: "'tnum'"
  row:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    fontFeature: "'tnum'"
  body:
    fontFamily: "Source Serif 4, Hiragino Mincho ProN, Yu Mincho, Noto Serif JP, Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.1em"
  nav-label:
    fontFamily: "Archivo, Hiragino Sans, Yu Gothic, Noto Sans JP, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  none: "0px"
spacing:
  row: "10px"
  gap: "16px"
  gutter: "24px"
  block: "30px"
  column-gap: "48px"
  section: "56px"
components:
  button-primary:
    backgroundColor: "{colors.spot-blue}"
    textColor: "{colors.on-spot}"
    typography: "{typography.nav-label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.spot-blue-deep}"
    textColor: "{colors.on-spot}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    typography: "{typography.nav-label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.paper-ink}"
    textColor: "{colors.blue-black-ground}"
  masthead:
    backgroundColor: "{colors.spot-blue}"
    textColor: "{colors.on-spot}"
    height: "64px"
  language-switch-item:
    backgroundColor: "transparent"
    textColor: "{colors.on-spot}"
    typography: "{typography.label}"
    padding: "0 6px"
    height: "38px"
    width: "36px"
  programme-index-item:
    backgroundColor: "{colors.blue-black-ground}"
    textColor: "{colors.paper-ink-muted}"
    typography: "{typography.nav-label}"
    padding: "15px 18px"
  filter-field:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "0 2px"
    height: "44px"
  pager-page:
    textColor: "{colors.paper-ink-muted}"
    height: "40px"
    width: "40px"
  pager-page-current:
    backgroundColor: "{colors.spot-blue}"
    textColor: "{colors.on-spot}"
    height: "40px"
    width: "40px"
---

# Design System: Veloura

## Overview

**Creative North Star: "Repertory Programme"**

Every page is a listing in a printed repertory cinema programme. Two inks on newsprint: one body ink (black on light, paper on dark) plus one programme blue. Posters, stills and portraits are the only full colour on the page. Structure comes from rules, columns and type span, not from boxes, fills or depth.

Density is that of a reference listing: a running head of facts, a condensed caps title, a run-in data line, prose at reading measure, then ruled timetable rows. Rank is expressed by how many columns something spans and how heavy its rule is, not by inflating size everywhere; titles are scaled to leave the first viewport for content. The theme follows the stored choice or system preference, with dark as the token default (blue-black ground, paper ink, lighter blue); light is newsprint with black ink and a deeper blue. The masthead spot blue is identical in both.

Coverage: every route is built in this world (`app/programme.css` for tokens, masthead, buttons, the film entry block and reference sections; `app/programme-pages.css` for listings, rails, people, studios, search, pager, status, loading and script rules). Home reuses the film entry block for the week's lead film, then rails. The site reads in English, Vietnamese and Japanese. Status: not reviewed by a finish reviewer since the site-wide rollout.

**Key Characteristics:**
- Two inks plus imagery; blue marks the masthead, active states and data labels.
- Archivo condensed caps for titles and labels, Source Serif 4 only for running prose.
- 2px solid rules for structure, 1px hairlines between rows, 6px blue bars for section heads, status heads and the active index or tab mark.
- Square corners and zero shadows everywhere; no logos.
- Tabular figures site-wide.
- Plain, functional copy: titles and intros say what the page does.

## Colors

Two inks on a tinted ground; the theme swaps ground and ink, the blue shifts lightness to keep contrast.

Note on token names in code: `--ink` is the page ground and `--paper` is the text colour (inherited naming). Read them as "ground" and "ink".

### Primary
- **Spot Blue** (spot-blue): the masthead band, primary button fill, the current page in the pager and text selection, same in both themes, always with white (on-spot) text. Hover and focus deepen to **Spot Blue Deep**, which also fills hovered masthead controls (language links, theme toggle, focused search).
- **Programme Blue** (programme-blue on light, periwinkle-programme-blue on dark): the second ink inside the page. Section, rail and status bars; the active programme-index and search-tab bar; the alphabet mark; focus outlines; data labels (watch rows, filter labels, fact-grid and table heads, known-for label, studio meta, certificate, running-head lead); scores in cards and tables; hover colour for row links and link underlines. Certifications use it too; there is no green.

### Neutral
- **Blue-Black Ground / Newsprint Ground**: page, sticky index, mobile menu panel and footer background (dark / light).
- **Blue-Black Panel / Newsprint Panel**: poster and portrait placeholder fill, and the loading shimmer base.
- **Paper Ink / Black Ink**: body text, titles, and the 2px structural rules (`--rule`).
- **Paper Ink Muted / Black Ink Muted**: secondary text, original titles, card meta lines, score labels, inactive index items, tabs and pager pages, secondary links.
- **Hairline on Dark / on Light**: 1px row dividers and resting link underlines.

### Named Rules
**The Two Inks Rule.** Nothing on the page is coloured except body ink, the programme blue, and posters, stills and portraits. No third accent, no status colours, no gradients, no logos (provider, company and suggestion logos are names in type).

**The Blue Marks Rule.** Blue marks what is active or what labels data. It never fills large surfaces except the masthead band, the primary button and the current pager page.

## Typography

**Display Font:** Archivo variable, width axis 62..100, weight 400..900 (Japanese fallback Hiragino Sans, Yu Gothic, Noto Sans JP)
**Body Font:** Source Serif 4, optical sizes (Japanese fallback Hiragino Mincho ProN, Yu Mincho, Noto Serif JP)

**Character:** A condensed grotesk set in heavy caps does the programme's shouting and labelling; a bookish serif carries synopses, intros, biographies and reviews. Both load from Google Fonts in one request.

### Hierarchy
- **Display** (900, width 62%, line-height 0.84, uppercase, balanced): the film entry title (film page and the home lead). Steps down by length: `is-long` to clamp(36px, 4.4vw, 72px) at 0.86, `is-xlong` to clamp(30px, 3.4vw, 54px) at 0.9.
- **Page title** (900, width 62%, line-height 0.88, uppercase, max 28ch): the listing-page title under the running head. **Status title** (900, width 62%, line-height 0.9): error and empty-state heads.
- **Headline** (800, width 70%, line-height 0.95, uppercase): reference section heads under a 6px blue bar. **Headline compact** is the same voice one step smaller for rail and studio heads.
- **Title** (700, 18px): region heads in release and provider rows. Person-row names run at 20px 700; film-card titles at 16px 600. Score figures use 800 at width 75%, 34px; the sidebar head uses 800 at width 75%, 20px uppercase.
- **Data** (600, 17px, line-height 1.4): the run-in data line under the title. **Row** (500-600, 15-16px): values in timetable rows, film tables, filters, fact grids and studio film lists.
- **Body** (Source Serif 4, 400, 19px / 18px under 860px, line-height 1.6, max 65ch): synopsis and page intros. Biography 18px at 1.65, reviews and rail notes 17px, status messages 18px.
- **Label** (700, 11-12px, 0.1em tracking, uppercase): table and row labels, filter labels, fact-grid terms, score labels, watch caption. **Nav label** (600-700, 13-14px, 0.06-0.08em, uppercase): masthead nav, buttons, running head, listing note, footer links, programme index, search tabs, mobile menu.
- **Wordmark** (900, width 70%, 30px, uppercase, 0.02em): masthead brand; 44px in the footer.

### Named Rules
**The Tabular Rule.** `font-variant-numeric: tabular-nums` is set on body; every figure (years, runtimes, scores, dates, page numbers) aligns in columns.

**The Serif Is For Reading Rule.** Source Serif 4 appears only in running prose (synopsis, page intro, biography, reviews, status message, empty-listing note). Titles, labels, data and navigation are Archivo.

**The Script Rule.** Type follows the document language (`html lang`, set per locale). Under `:lang(ja)` the condensed titles (entry, page, status) drop to full width (100%), weight 800, no tracking, line-height 1.12, and smaller sizes because kana and kanji are full-width (entry clamp(30px, 4vw, 64px), long clamp(26px, 3vw, 48px), xlong clamp(24px, 2.4vw, 38px); page title clamp(28px, 3.2vw, 46px)); section heads go full width at 1.2; uppercase label tracking tightens to 0.04em. Under `:lang(vi)` titles open to line-height 1.02 and section heads to 1.08 so stacked diacritics clear the line above.

**The Plain Title Rule.** Titles and descriptions say what the page does, in plain functional words. No quotes, taglines or editorial flourishes; film taglines are not shown in the entry block, and genres and studios carry no blurbs.

## Layout

One module for every surface: the content column is `min(1420px, 100% - 96px)`, `min(100% - 56px, 1120px)` at 1180px and below, and `100% - 36px` at 560px and below. The masthead inner width matches (100% - 32px under 860px); under 1020px the masthead language links move into the mobile menu. Every page head, listing and reference section shares these column edges.

The entry block is a 12-column split: main column 9fr, side column 3fr (min 200px), gap 32px by 48px. Under 860px it collapses to one column and the side column becomes a 112px poster beside the score. The running head stacks vertically under 860px.

Listing pages open with the page head (running head, title, optional serif intro, then ruled filters), a listing note, then content: a poster grid of `auto-fill, minmax(176px, 1fr)` at 40px by 24px gaps; person rows in `minmax(520px, 1fr)` columns 48px apart; a genre directory in `minmax(220px, 1fr)` columns; studio entries split 5fr / 7fr (one column under 860px). Rails show six films across above 1180px, scroll sideways with snap points, and drop to 42%-wide cards with 16px gaps under 860px. Search tabs run four across, two under 860px.

Vertical rhythm: rows at 10px padding, 16px gaps, 24px gutters, ~30px between entry blocks, 56px above the reference layout, each rail and the pager, 64px below the entry grid (48px on mobile), 96px at the foot of listings. The programme index is sticky under the masthead; sections scroll-land 46px below the top so only one rule shows. On phones the index scrolls sideways with its scrollbar hidden and a 48px fade on the cut-off edge.

## Elevation & Depth

Flat. There are no shadows and no backdrop filters; depth is conveyed by rule weight and by opaque grounds (the sticky index and the mobile menu panel, which is the page ground inside a 2px rule).

### Named Rules
**The Rules Not Boxes Rule.** Separate content with a 2px rule (structure), a 1px hairline (rows) or a 6px blue bar (section, rail and status heads; active index and tab). Do not wrap content in filled or bordered cards.

## Shapes

Square corners everywhere (0px), including buttons, inputs, the language switcher and pager. Posters and portraits are 2:3 rectangles with `object-fit: cover`; empty ones print the title in condensed caps on the panel fill. The only drawn mark is the external-link arrow: a 10px stroked SVG, square line caps, 1.6 stroke, current colour.

## Components

### Buttons
Printed and blunt: square, 44px tall, uppercase 13px nav-label type, 2px border.
- **Primary:** spot blue fill, white text; hover/focus deepens to spot blue deep.
- **Ghost / Outline:** transparent with a 2px body-ink border and body-ink text; hover/focus fills with body ink and the text turns to ground colour.
- **Text link:** uppercase body-ink label on a 2px blue underline ("see all" in rail heads).
- **Motion:** colour transitions only, 160ms ease. Buttons never lift or translate.

### Navigation (masthead)
A full-width spot-blue band, 64px min-height, wordmark left, uppercase 13px nav in white, search framed by one 2px white (85%) border with transparent fill (spot blue deep while focused), language links and theme toggle. Under 1020px the nav, search and languages fold into the mobile menu: a page-ground panel in a 2px rule, 14px uppercase links that turn blue on hover, the search as a single 2px bottom rule.

### Language Switcher
EN / VI / JA as plain 12px uppercase links, 36 by 38px targets. The current language carries a 2px border (white 85% in the masthead, current colour in the menu); hover fills with spot blue deep. No flags.

### Programme Index (signature)
Sticky ruled strip: 2px rule above, hairline below, opaque ground. Items are 13px 700 uppercase labels at 0.06em, muted at rest, body ink on hover/focus. The current section (`aria-current`) gets a 6px blue bar along its top edge that wipes in from the left over 260ms `cubic-bezier(0.16, 1, 0.3, 1)`; reduced motion removes the transition. **Search tabs** reuse the same bar over a hairline, with a count line under each muted label; there is only ever one active mark.

### Film Entry Block (signature)
Running head (2px rule below, uppercase nav label, first item in blue), condensed title, optional muted original title, run-in data line between a 2px rule and a hairline (certificate and inline labels in blue), serif synopsis at 65ch, where-to-watch timetable, then primary and ghost buttons. Side column: poster, then a two-up score block under a 2px rule (label 11px muted, figure 34px condensed). The home page uses this block for the week's lead film.

### Page Head
The listing pages' version of the entry block: running head (section left in blue, count right), page title, optional serif intro, then optional filters. Used on discover, genres, people, person, productions and search.

### Filters
Ruled form under a 2px rule: blue 12px uppercase labels over 44px fields that are only a 2px bottom rule (blue when focused, no outline box). The alphabet strip under it marks the current letter with a 3px blue top bar.

### Film Card and Rail
Card: 2:3 poster on the panel fill, 16px 600 title, then one 13px muted tabular line of year and genres with the score pushed right in blue. Hover underlines the title in 2px blue and drops the poster to 86% opacity. A rail is a section head (6px bar, compact headline, optional count or text link) over a sideways-scrolling track of cards.

### Ruled Rows and Tables (timetable, releases, providers, companies, people, filmography, studios)
Two-column label/value rows: blue uppercase 12px label in a fixed column (`max-content` or 9ch), 15-16px value, 10px vertical padding, hairline between rows, 2px rule over each group. **Person rows** put a 72px portrait (56px on mobile) beside a 20px name, a muted uppercase meta line and a blue "known for" label over linked titles. The **filmography table** has fixed columns (year 5ch muted, title 45% semibold, role muted, score 7ch right in blue) so folded rows line up. **Studio entries** carry blue meta and a three-column text timetable (year, title, score). The **fact grid** on person pages is the same label-over-value pattern in `minmax(220px, 1fr)` cells. Links underline in hairline at rest (1px, 3-4px offset) and turn blue on hover; external links append the drawn arrow.

### Pager
Under a 2px rule: previous and next buttons at the ends, numbered pages in the middle as 40px squares (muted, body ink on hover, current page filled spot blue), and a centred uppercase status line.

### Status Panel
Error and empty states: a 6px blue bar, status title, serif message at 60ch, then a primary button home. No eyebrow above the title.

### Loading
A skeleton in the shape of the entry block (running head, title, data line) over a poster grid, shimmering between panel fill and hairline; reduced motion stops it.

## Do's and Don'ts

### Do:
- **Do** keep every page in two inks plus imagery; mark active and labelled data in programme blue.
- **Do** rank by span and rule weight: 2px rule over a group, 1px hairline between rows, 6px blue bar over a section head.
- **Do** set titles in Archivo condensed caps (width 62-75%, 800-900) and running prose in Source Serif 4 at 65ch.
- **Do** keep figures tabular and align label/value rows in fixed label columns.
- **Do** use the one content module and its breakpoints (1420 / 1180 / 1020 / 860 / 560px) for every surface.
- **Do** open every listing with the page head and reuse the film entry block for any single-film lead.
- **Do** write titles and intros that say plainly what the page does, and check each title in Japanese and Vietnamese.

### Don't:
- **Don't** use shadows, rounded corners, backdrop blur or translate-on-hover.
- **Don't** introduce a third colour (status green, warm accent, gradients); certifications use the programme blue.
- **Don't** show logos; providers, companies and search suggestions are set as names.
- **Don't** wrap rows in cards or filled panels; release, provider, company and person groups are ruled rows.
- **Don't** set titles, labels or data in the serif.
- **Don't** put a dark backdrop hero with a floating poster behind the title.
- **Don't** add taglines, quotes, eyebrows or editorial blurbs to page heads, entries or status panels.
- **Don't** scale titles back up; the display and page-title clamps leave the first viewport for content.
