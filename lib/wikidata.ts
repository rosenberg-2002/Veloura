import { AWARD_IDS } from "./awards";
import { getLocale } from "./i18n";
import { memoCache } from "./memo";

/**
 * Awards come from Wikidata (TMDB has none). Every query is keyed by a Wikidata id we already know
 * (from TMDB's external_ids or the curated list), so ids are validated before they reach SPARQL.
 */
const ENDPOINT = "https://query.wikidata.org/sparql";
const ENTITY = "http://www.wikidata.org/entity/";
const TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 2;
const QID = /^Q[1-9]\d*$/;

type Term = { value: string };
type Binding = Partial<Record<string, Term>>;

export type Credit = { name: string; tmdb?: string };
export type Nominee = { key: string; film: Credit | null; people: Credit[] };
export type AwardYear = { year: string; winners: Nominee[]; nominees: Nominee[] };
export type TitleAward = { award: string; name: string; year: string; won: boolean; people: Credit[] };
export type AwardSummary = { award: string; name: string; latestYear: string; latest: Nominee[] };

export function isQid(value: string | null | undefined): value is string {
  return Boolean(value && QID.test(value));
}

/**
 * TSV rows, for big results holding only ids, dates and short literals (escapes are not handled).
 * A full Best Picture history is ~950 KB as JSON but ~260 KB as TSV and parses about 5x faster,
 * which matters under the Workers CPU limit.
 */
function parseTsv(text: string): Binding[] {
  const [head = "", ...lines] = text.split("\n");
  const names = head.split("\t").map((name) => name.trim().replace(/^\?/, ""));
  return lines.filter(Boolean).map((line) => {
    const row: Binding = {};
    line.replace(/\r$/, "").split("\t").forEach((cell, index) => {
      if (cell) row[names[index]] = { value: cell.startsWith("<") ? cell.slice(1, -1) : cell.slice(1, cell.lastIndexOf('"')) };
    });
    return row;
  });
}

// Awards change a few times a year; an hour keeps Wikidata's slow queries and rate limit at bay.
const sparqlCache = memoCache<Binding[]>(40, 60 * 60_000);

function sparql(query: string, format: "json" | "tsv" = "json"): Promise<Binding[]> {
  return sparqlCache(`${format}\n${query}`, () => fetchSparql(query, format));
}

/**
 * Queries normally answer in 0.5–4.5 s from hkg1 (measured in Vercel logs), but Wikidata has short
 * busy spells where a request hangs past the timeout. One retry rides those out; successes then
 * sit in the data cache for a day, so a title that loaded once does not fail again.
 */
async function fetchSparql(query: string, format: "json" | "tsv"): Promise<Binding[]> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fetchSparqlOnce(query, format, attempt);
    } catch (error) {
      const retryable = !(error instanceof WikidataError) || error.status === 429 || error.status >= 500;
      if (attempt >= MAX_ATTEMPTS || !retryable) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
  }
}

class WikidataError extends Error {
  constructor(readonly status: number, retryAfter: string | null) {
    super(`Wikidata returned HTTP ${status} (retry-after ${retryAfter ?? "-"}).`);
  }
}

async function fetchSparqlOnce(query: string, format: "json" | "tsv", attempt: number): Promise<Binding[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = Date.now();
  let status = 0;
  try {
    const response = await fetch(`${ENDPOINT}?query=${encodeURIComponent(query)}`, {
      headers: {
        Accept: format === "tsv" ? "text/tab-separated-values" : "application/sparql-results+json",
        // Wikimedia's User-Agent policy asks for a client name plus a way to reach the operator.
        "User-Agent": "Veloura/1.0 (https://veloura-cine.vercel.app; film reference site built on TMDB data)",
      },
      signal: controller.signal,
      // Shared across instances through the Next data cache, not just this isolate's memo.
      next: { revalidate: 86_400 },
    });
    status = response.status;
    if (!response.ok) throw new WikidataError(status, response.headers.get("retry-after"));
    const rows = format === "tsv"
      ? parseTsv(await response.text())
      : ((await response.json()) as { results: { bindings: Binding[] } }).results.bindings;
    const elapsed = Date.now() - started;
    if (elapsed > 3_000 || attempt > 1) console.info(`[wikidata] ${format} attempt ${attempt}: ${rows.length} rows in ${elapsed}ms`);
    return rows;
  } catch (error) {
    // Visible in Vercel runtime logs: tells a slow query apart from a block or a rate limit.
    console.warn(`[wikidata] ${format} attempt ${attempt} failed after ${Date.now() - started}ms (status ${status || "none"}): ${error instanceof Error ? error.message : error}`);
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const id = (term?: Term) => term?.value.replace(ENTITY, "") ?? "";
const year = (term?: Term) => term?.value.slice(0, 4) ?? "";
/** The label service returns the bare id when an item has no label in any requested language. */
const label = (term?: Term) => (term && !QID.test(term.value) ? term.value : "");

function addCredit(list: Credit[], name: string, tmdb?: string) {
  if (name && !list.some((credit) => credit.name === name)) list.push({ name, tmdb });
}

/** "mul" is Wikidata's shared default label; many film items now only carry that one. */
async function labelLanguages() {
  return `${await getLocale()},mul,en`;
}

/** Wins and nominations for one film or series, including those credited to its people "for" it. */
export async function getTitleAwards(qid: string): Promise<TitleAward[]> {
  if (!isQid(qid)) return [];
  const rows = await sparql(`SELECT ?kind ?award ?awardLabel ?time ?person ?personLabel ?tmdb WHERE {
    VALUES ?work { wd:${qid} }
    { ?work p:P166 ?st. ?st ps:P166 ?award. BIND("win" AS ?kind) BIND(?work AS ?person) }
    UNION { ?person p:P166 ?st. ?st ps:P166 ?award; pq:P1686 ?work. BIND("win" AS ?kind) }
    UNION { ?work p:P1411 ?st. ?st ps:P1411 ?award. BIND("nom" AS ?kind) BIND(?work AS ?person) }
    UNION { ?person p:P1411 ?st. ?st ps:P1411 ?award; pq:P1686 ?work. BIND("nom" AS ?kind) }
    OPTIONAL { ?st pq:P585 ?time }
    OPTIONAL { ?person wdt:P4985 ?tmdb }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${await labelLanguages()}". }
  }`);

  const entries = new Map<string, TitleAward & { nominated: Credit[] }>();
  for (const row of rows) {
    const name = label(row.awardLabel);
    if (!name) continue;
    const award = id(row.award);
    const key = `${award}|${year(row.time)}`;
    const entry = entries.get(key) ?? { award, name, year: year(row.time), won: false, people: [], nominated: [] };
    const won = row.kind?.value === "win";
    entry.won ||= won;
    if (id(row.person) !== qid) addCredit(won ? entry.people : entry.nominated, label(row.personLabel), row.tmdb?.value);
    entries.set(key, entry);
  }

  return Array.from(entries.values(), ({ nominated, ...entry }) => ({ ...entry, people: entry.won && entry.people.length ? entry.people : nominated }))
    .sort((a, b) => b.year.localeCompare(a.year) || Number(b.won) - Number(a.won) || a.name.localeCompare(b.name));
}

/**
 * Who a statement credits: films are recipients themselves, people carry the film in "for work".
 * Names come from `names` when labels were fetched separately, otherwise from the row's labels.
 */
function nomineeParts(row: Binding, names?: Map<string, string>) {
  const nameOf = (entity?: Term, rowLabel?: Term) => (names ? names.get(id(entity)) ?? "" : label(rowLabel));
  // Some statements name the film "for" itself; that is a film award, not a person's.
  const work = id(row.work) === id(row.r) ? "" : id(row.work);
  const film: Credit = work
    ? { name: nameOf(row.work, row.workLabel), tmdb: row.workFilm?.value }
    : { name: nameOf(row.r, row.rLabel), tmdb: row.rFilm?.value };
  const person = work ? { name: nameOf(row.r, row.rLabel), tmdb: row.rPerson?.value } : null;
  return { key: work || id(row.r), film: film.name ? film : null, person };
}

/** Labels for a set of items, in one small request. */
async function labelsFor(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const rows = await sparql(`SELECT ?item ?itemLabel WHERE {
    VALUES ?item { ${ids.map((item) => `wd:${item}`).join(" ")} }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${await labelLanguages()}". }
  }`);
  return new Map(rows.map((row) => [id(row.item), label(row.itemLabel)]));
}

export type AwardHistory = { name: string; decades: string[]; decade: string; years: AwardYear[] };

/**
 * One curated category, one decade at a time. The label service is the slow part of Wikidata
 * (a full Best Picture history with labels takes ~16 s), so statements come first without labels
 * and only the chosen decade's items get named.
 * shortcut: statements without a date are left out.
 */
export async function getAwardHistory(awardId: string, requestedDecade: string): Promise<AwardHistory | null> {
  if (!AWARD_IDS.includes(awardId)) return null;
  const rows = (await sparql(`SELECT ?kind ?time ?r ?rFilm ?rPerson ?work ?workFilm WHERE {
    VALUES ?award { wd:${awardId} }
    { ?r p:P166 ?st. ?st ps:P166 ?award. BIND("win" AS ?kind) }
    UNION { ?r p:P1411 ?st. ?st ps:P1411 ?award. BIND("nom" AS ?kind) }
    OPTIONAL { ?st pq:P585 ?time }
    OPTIONAL { ?st pq:P1686 ?work. OPTIONAL { ?work wdt:P4947 ?workFilm } }
    OPTIONAL { ?r wdt:P4947 ?rFilm }
    OPTIONAL { ?r wdt:P4985 ?rPerson }
  }`, "tsv")).filter((row) => row.time);

  const decadeOf = (row: Binding) => `${year(row.time).slice(0, 3)}0`;
  const decades = Array.from(new Set(rows.map(decadeOf))).sort().reverse();
  const decade = decades.includes(requestedDecade) ? requestedDecade : decades[0] ?? "";
  const inDecade = rows.filter((row) => decadeOf(row) === decade);
  const names = await labelsFor([awardId, ...new Set(inDecade.flatMap((row) => [id(row.r), id(row.work)]).filter(Boolean))]);

  const byYear = new Map<string, { winners: Map<string, Nominee>; nominees: Map<string, Nominee> }>();
  for (const row of inDecade) {
    const { key, film, person } = nomineeParts(row, names);
    if (!film && !person?.name) continue;
    const bucket = byYear.get(year(row.time)) ?? { winners: new Map(), nominees: new Map() };
    const group = row.kind?.value === "win" ? bucket.winners : bucket.nominees;
    const nominee = group.get(key) ?? { key, film, people: [] };
    if (person) addCredit(nominee.people, person.name, person.tmdb);
    group.set(key, nominee);
    byYear.set(year(row.time), bucket);
  }

  const years = Array.from(byYear, ([value, { winners, nominees }]) => ({
    year: value,
    winners: Array.from(winners.values()),
    // By name too: Wikidata sometimes credits people to a duplicate item of the winning film.
    nominees: Array.from(nominees.values()).filter((nominee) => !winners.has(nominee.key)
      && !Array.from(winners.values()).some((winner) => winner.film?.name && winner.film.name === nominee.film?.name)),
  })).sort((a, b) => b.year.localeCompare(a.year));

  return { name: names.get(awardId) || awardId, decades, decade, years };
}

/** Every curated category's name plus its most recent winner, for the awards index. */
export async function getAwardSummaries(): Promise<Map<string, AwardSummary>> {
  const since = `${new Date().getUTCFullYear() - 3}-01-01T00:00:00Z`;
  const rows = await sparql(`SELECT ?award ?awardLabel ?time ?r ?rLabel ?rFilm ?rPerson ?work ?workLabel ?workFilm WHERE {
    VALUES ?award { ${AWARD_IDS.map((award) => `wd:${award}`).join(" ")} }
    OPTIONAL {
      ?r p:P166 ?st. ?st ps:P166 ?award; pq:P585 ?time.
      FILTER(?time >= "${since}"^^xsd:dateTime)
      OPTIONAL { ?st pq:P1686 ?work. OPTIONAL { ?work wdt:P4947 ?workFilm } }
      OPTIONAL { ?r wdt:P4947 ?rFilm }
      OPTIONAL { ?r wdt:P4985 ?rPerson }
    }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${await labelLanguages()}". }
  }`);

  const summaries = new Map<string, AwardSummary>();
  for (const row of rows) {
    const award = id(row.award);
    const summary = summaries.get(award) ?? { award, name: label(row.awardLabel) || award, latestYear: "", latest: [] };
    summaries.set(award, summary);
    if (!row.r) continue;
    const rowYear = year(row.time);
    if (rowYear < summary.latestYear) continue;
    if (rowYear > summary.latestYear) Object.assign(summary, { latestYear: rowYear, latest: [] });
    const { key, film, person } = nomineeParts(row);
    const nominee = summary.latest.find((item) => item.key === key) ?? { key, film, people: [] };
    if (!summary.latest.includes(nominee)) summary.latest.push(nominee);
    if (person) addCredit(nominee.people, person.name, person.tmdb);
  }
  return summaries;
}
