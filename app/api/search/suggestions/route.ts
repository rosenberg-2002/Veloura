import { NextRequest, NextResponse } from "next/server";
import { getI18n, type Formats } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { tmdbFetch } from "@/lib/tmdb";
import type { MovieSummary } from "@/lib/types";

const ITEMS_PER_GROUP = 2;

type SearchResponse<T> = { results: T[] };

type PersonSearchResult = {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department?: string;
  known_for?: Array<{ title?: string; name?: string }>;
};

type CompanySearchResult = {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country?: string;
};

type SuggestionKind = "movie" | "person" | "production";

type SearchSuggestion = {
  id: number;
  kind: SuggestionKind;
  title: string;
  subtitle: string;
  imagePath: string | null;
  href: string;
};

type SuggestionGroup = {
  label: string;
  items: SearchSuggestion[];
};

function movieSuggestions(results: MovieSummary[]): SearchSuggestion[] {
  return results.slice(0, ITEMS_PER_GROUP).map((movie) => ({
    id: movie.id,
    kind: "movie",
    title: movie.title,
    subtitle: movie.release_date?.slice(0, 4) || "",
    imagePath: movie.poster_path,
    href: `/movie/${movie.id}`,
  }));
}

function personSuggestions(results: PersonSearchResult[], m: Messages): SearchSuggestion[] {
  return results.slice(0, ITEMS_PER_GROUP).map((person) => ({
    id: person.id,
    kind: "person",
    title: person.name,
    subtitle: person.known_for?.[0]?.title || person.known_for?.[0]?.name || (person.known_for_department ? m.departments[person.known_for_department] ?? person.known_for_department : ""),
    imagePath: person.profile_path,
    href: `/person/${person.id}`,
  }));
}

function companySuggestions(results: CompanySearchResult[], m: Messages, f: Formats): SearchSuggestion[] {
  return results.slice(0, ITEMS_PER_GROUP).map((company) => ({
    id: company.id,
    kind: "production",
    title: company.name,
    subtitle: company.origin_country ? f.region(company.origin_country) : m.searchPage.company,
    imagePath: null, // two inks: no full-colour logos
    href: `/company/${company.id}`,
  }));
}

function fulfilledValue<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

export async function GET(request: NextRequest) {
  const { m, f } = await getI18n();
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) || "";

  if (query.length < 2) {
    return NextResponse.json({ groups: [] satisfies SuggestionGroup[] });
  }

  const [movieResult, personResult, companyResult] = await Promise.allSettled([
    tmdbFetch<SearchResponse<MovieSummary>>("/search/movie", { query, page: 1, include_adult: false }),
    tmdbFetch<SearchResponse<PersonSearchResult>>("/search/person", { query, page: 1, include_adult: false }),
    tmdbFetch<SearchResponse<CompanySearchResult>>("/search/company", { query, page: 1 }),
  ]);

  const movies = fulfilledValue(movieResult);
  const people = fulfilledValue(personResult);
  const companies = fulfilledValue(companyResult);
  const groups: SuggestionGroup[] = [
    { label: m.search.groups.movies, items: movies ? movieSuggestions(movies.results) : [] },
    { label: m.search.groups.people, items: people ? personSuggestions(people.results, m) : [] },
    { label: m.search.groups.productions, items: companies ? companySuggestions(companies.results, m, f) : [] },
  ].filter((group) => group.items.length > 0);

  return NextResponse.json(
    { groups },
    // Labels and titles depend on the language cookie.
    { headers: { "Cache-Control": "private, max-age=60", Vary: "Cookie" } },
  );
}
