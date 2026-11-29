import type { Metadata } from "next";
import Link from "next/link";
import { MovieCard } from "@/components/MovieCard";
import { PageHead } from "@/components/PageHead";
import { Pager } from "@/components/Pager";
import { StatusPanel } from "@/components/StatusPanel";
import { getI18n, type Formats } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { firstSearchParam, parsePageParam, type SearchParam } from "@/lib/search-params";
import { imageUrl, tmdbFetch } from "@/lib/tmdb";
import type { MovieSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  // Result pages are thin and endless; Google asks sites not to index their own search results.
  return { title: m.searchPage.running, robots: { index: false, follow: true } };
}


type SearchCategory = "all" | "movies" | "people" | "productions";
const categoryValues: SearchCategory[] = ["all", "movies", "people", "productions"];

type SearchProps = {
  searchParams: Promise<{ q?: SearchParam; type?: SearchParam; page?: SearchParam }>;
};

type SearchPageResponse<T> = {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
};

type KnownForWork = {
  id: number;
  media_type?: "movie" | "tv";
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
};

type PersonResult = {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department?: string;
  known_for?: KnownForWork[];
};

type CompanyResult = {
  id: number;
  name: string;
  origin_country?: string;
};

function normalizeCategory(value: SearchParam): SearchCategory {
  const categoryValue = firstSearchParam(value);
  if (categoryValue === "company") return "productions";
  return categoryValues.includes(categoryValue as SearchCategory) ? categoryValue as SearchCategory : "all";
}

function SearchForm({ query = "", category = "all", autoFocus = false, m }: { query?: string; category?: SearchCategory; autoFocus?: boolean; m: Messages }) {
  return (
    <form className="filters" action="/search" role="search">
      <label className="filters-search">
        <span>{m.searchPage.term}</span>
        <input autoFocus={autoFocus} name="q" defaultValue={query} placeholder={m.searchPage.placeholder} type="search" />
      </label>
      <label>
        <span>{m.searchPage.lookIn}</span>
        <select name="type" defaultValue={category}>
          {categoryValues.map((value) => <option key={value} value={value}>{m.searchPage.categories[value].label}</option>)}
        </select>
      </label>
      <button className="button button-primary" type="submit">{m.searchPage.submit}</button>
    </form>
  );
}

function CategoryTabs({ query, active, m }: { query: string; active: SearchCategory; m: Messages }) {
  return (
    <nav className="tabs" aria-label={m.searchPage.categoriesLabel}>
      {categoryValues.map((value) => (
        <Link aria-current={active === value ? "page" : undefined} key={value} href={`/search?q=${encodeURIComponent(query)}&type=${value}`}>
          <strong>{m.searchPage.categories[value].label}</strong>
          <span>{m.searchPage.categories[value].hint}</span>
        </Link>
      ))}
    </nav>
  );
}

function PersonRow({ person, m }: { person: PersonResult; m: Messages }) {
  const profile = imageUrl(person.profile_path, "w185");
  const knownFor = (person.known_for || []).filter((work) => work.media_type === "movie").slice(0, 4);
  return (
    <li className="person-row">
      <Link className="person-row-photo" href={`/person/${person.id}`} tabIndex={-1} aria-hidden="true">
        {profile ? <img src={profile} alt="" loading="lazy" width={185} height={278} /> : <span>{person.name.charAt(0)}</span>}
      </Link>
      <div>
        <h3><Link href={`/person/${person.id}`}>{person.name}</Link></h3>
        <p className="person-row-meta">{person.known_for_department ? (m.departments[person.known_for_department] ?? person.known_for_department) : m.person.professional}</p>
        {knownFor.length > 0 && (
          <p className="person-row-known">
            <span>{m.searchPage.knownFor}</span>
            {knownFor.map((work, index) => (
              <span key={work.id}>{index > 0 && " · "}<Link href={`/movie/${work.id}`}>{work.title || work.name}</Link> <small>{(work.release_date || work.first_air_date || "").slice(0, 4)}</small></span>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

function CompanyRow({ company, m, f }: { company: CompanyResult; m: Messages; f: Formats }) {
  return (
    <li className="company-row">
      <Link href={`/company/${company.id}`}>
        <strong>{company.name}</strong>
        <span>{company.origin_country ? m.searchPage.basedIn(f.region(company.origin_country)) : m.searchPage.company}</span>
      </Link>
    </li>
  );
}

function ResultHeading({ title, count }: { title: string; count: string }) {
  return (
    <div className="rail-head">
      <div><h2>{title}</h2></div>
      <span>{count}</span>
    </div>
  );
}

export default async function SearchPage({ searchParams }: SearchProps) {
  const { m, f } = await getI18n();
  const params = await searchParams;
  const query = firstSearchParam(params.q).trim();
  const category = normalizeCategory(params.type);
  const page = parsePageParam(params.page);

  if (!query) {
    return (
      <main className="listing-page">
        <PageHead running={m.searchPage.running} title={m.searchPage.emptyTitle} intro={m.searchPage.intro}>
          <SearchForm category={category} autoFocus m={m} />
          <CategoryTabs query="" active={category} m={m} />
        </PageHead>
      </main>
    );
  }

  let movies: SearchPageResponse<MovieSummary> | null = null;
  let people: SearchPageResponse<PersonResult> | null = null;
  let companies: SearchPageResponse<CompanyResult> | null = null;
  let resultPages = 1;

  try {
    if (category === "all") {
      [movies, people, companies] = await Promise.all([
        tmdbFetch<SearchPageResponse<MovieSummary>>("/search/movie", { query, page: 1, include_adult: false }),
        tmdbFetch<SearchPageResponse<PersonResult>>("/search/person", { query, page: 1, include_adult: false }),
        tmdbFetch<SearchPageResponse<CompanyResult>>("/search/company", { query, page: 1 }),
      ]);
    } else if (category === "movies") {
      movies = await tmdbFetch<SearchPageResponse<MovieSummary>>("/search/movie", { query, page, include_adult: false });
      resultPages = movies.total_pages;
    } else if (category === "people") {
      people = await tmdbFetch<SearchPageResponse<PersonResult>>("/search/person", { query, page, include_adult: false });
      resultPages = people.total_pages;
    } else {
      companies = await tmdbFetch<SearchPageResponse<CompanyResult>>("/search/company", { query, page });
      resultPages = companies.total_pages;
    }
  } catch {
    return <main className="page-shell"><StatusPanel title={m.searchPage.error.title} message={m.searchPage.error.message} /></main>;
  }

  const hasResults = Boolean(movies?.results.length || people?.results.length || companies?.results.length);
  const total = (movies?.total_results ?? 0) + (people?.total_results ?? 0) + (companies?.total_results ?? 0);

  return (
    <main className="listing-page">
      <PageHead running={m.searchPage.running} meta={m.searchPage.matches(f.number(total))} title={m.searchPage.resultsFor(query)}>
        <SearchForm query={query} category={category} m={m} />
        <CategoryTabs query={query} active={category} m={m} />
      </PageHead>

      <div className="content-shell">
        {!hasResults && <StatusPanel title={m.searchPage.noMatch.title} message={m.searchPage.noMatch.message} />}

        {movies && movies.results.length > 0 && (
          <section className="result-section" aria-labelledby="movie-results">
            <ResultHeading title={m.searchPage.categories.movies.label} count={m.searchPage.matches(f.number(movies.total_results))} />
            <div className="listing-grid" id="movie-results">
              {movies.results.map((movie, index) => <MovieCard key={movie.id} movie={movie} priority={index < 5} />)}
            </div>
          </section>
        )}

        {people && people.results.length > 0 && (
          <section className="result-section" aria-label={m.searchPage.categories.people.label}>
            <ResultHeading title={m.searchPage.categories.people.label} count={m.searchPage.matches(f.number(people.total_results))} />
            <ol className="person-list">
              {people.results.map((person) => <PersonRow key={person.id} person={person} m={m} />)}
            </ol>
          </section>
        )}

        {companies && companies.results.length > 0 && (
          <section className="result-section" aria-label={m.searchPage.categories.productions.label}>
            <ResultHeading title={m.searchPage.categories.productions.label} count={m.searchPage.matches(f.number(companies.total_results))} />
            <ul className="company-list">
              {companies.results.map((company) => <CompanyRow key={company.id} company={company} m={m} f={f} />)}
            </ul>
          </section>
        )}

        {hasResults && (
          <Pager
            page={page}
            total={Math.min(resultPages, 500)}
            label={m.searchPage.pages}
            href={(target) => `/search?q=${encodeURIComponent(query)}&type=${category}&page=${target}`}
          />
        )}
      </div>
    </main>
  );
}
