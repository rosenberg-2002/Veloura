import type { Metadata } from "next";
import Link from "next/link";
import { ExternalArrow } from "@/components/ExternalArrow";
import { PageHead } from "@/components/PageHead";
import { Pager } from "@/components/Pager";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n";
import { PRODUCTION_CATALOG } from "@/lib/production-catalog";
import { firstSearchParam, type SearchParam } from "@/lib/search-params";
import { getMoviePage, imageUrl, movieYear, rating, tmdbFetch } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/productions", { title: m.productions.title, description: m.productions.intro });
}

const COMPANIES_PER_PAGE = 10;
const FILMS_PER_STUDIO = 6;

type CompanyDetails = {
  id: number;
  name: string;
  description: string;
  headquarters: string;
  homepage: string;
  logo_path?: string | null;
  origin_country: string;
};

type CompanySeed = Pick<CompanyDetails, "id" | "name" | "origin_country" | "logo_path">;
type CompanySearchResponse = { page: number; results: CompanySeed[]; total_pages: number; total_results: number };
type ProductionsPageProps = { searchParams: Promise<{ q?: SearchParam; page?: SearchParam }> };

async function loadStudio(seed: CompanySeed) {
  const [companyResult, moviesResult] = await Promise.allSettled([
    tmdbFetch<CompanyDetails>(`/company/${seed.id}`),
    getMoviePage("/discover/movie", { with_companies: seed.id, sort_by: "popularity.desc", include_adult: false, "vote_count.gte": 50 }),
  ]);
  const company = companyResult.status === "fulfilled" ? companyResult.value : { ...seed, description: "", headquarters: "", homepage: "" };
  const movies = moviesResult.status === "fulfilled" ? moviesResult.value.results.slice(0, FILMS_PER_STUDIO) : [];
  return { company, movies };
}

function pageHref(query: string, page: number): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const suffix = params.toString();
  return suffix ? `/productions?${suffix}` : "/productions";
}

export default async function ProductionsPage({ searchParams }: ProductionsPageProps) {
  const { m, f } = await getI18n();
  const params = await searchParams;
  const query = firstSearchParam(params.q).trim().slice(0, 80);
  const requestedPage = Number.parseInt(firstSearchParam(params.page), 10);
  let page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  let totalResults = PRODUCTION_CATALOG.length;
  let totalPages = Math.ceil(PRODUCTION_CATALOG.length / COMPANIES_PER_PAGE);
  let seeds: CompanySeed[] = [];

  if (query) {
    try {
      const tmdbPage = Math.ceil(page / 2);
      const response = await tmdbFetch<CompanySearchResponse>("/search/company", { query, page: tmdbPage });
      const offset = (page - 1) % 2 === 0 ? 0 : COMPANIES_PER_PAGE;
      seeds = response.results.slice(offset, offset + COMPANIES_PER_PAGE);
      totalResults = response.total_results;
      totalPages = Math.min(Math.ceil(response.total_results / COMPANIES_PER_PAGE), response.total_pages * 2, 1000);
    } catch {
      return <main className="page-shell"><StatusPanel title={m.productions.error.title} message={m.productions.error.message} /></main>;
    }
  } else {
    page = Math.min(page, totalPages);
    const start = (page - 1) * COMPANIES_PER_PAGE;
    seeds = PRODUCTION_CATALOG.slice(start, start + COMPANIES_PER_PAGE);
  }

  const studios = await Promise.all(seeds.map(loadStudio));

  return (
    <main className="listing-page">
      <PageHead running={m.productions.running} meta={m.productions.results(f.number(totalResults))} title={m.productions.title} intro={m.productions.intro}>
        <form action="/productions" className="filters">
          <label className="filters-search">
            <span>{m.productions.companyLabel}</span>
            <input defaultValue={query} name="q" placeholder={m.productions.placeholder} type="search" />
          </label>
          <button className="button button-primary" type="submit">{m.productions.submit}</button>
        </form>
        <nav className="alphabet" aria-label={m.productions.alphabet}>
          {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
            <a aria-current={query === letter ? "page" : undefined} href={pageHref(letter, 1)} key={letter}>{letter}</a>
          ))}
        </nav>
      </PageHead>

      <div className="content-shell">
        <p className="listing-note"><span>{query ? m.productions.matching(query) : m.productions.featured}</span></p>

        {studios.length ? (
          <div className="studio-list">
            {studios.map(({ company, movies }) => {
              const note = company.description;
              return (
                <article className="studio" key={company.id}>
                  <div className="studio-head">
                    <div className="studio-title">
                      {/* Logos are mostly dark on transparent, so they sit on a fixed light plate in both themes. */}
                      {company.logo_path && (
                        <span className="studio-logo">
                          <img src={imageUrl(company.logo_path, "w185") ?? undefined} alt="" loading="lazy" />
                        </span>
                      )}
                      <h2><Link href={`/company/${company.id}`}>{company.name}</Link></h2>
                    </div>
                    <span>{m.productions.number(company.id)}</span>
                  </div>
                  <div className="studio-body">
                    <div>
                      <p className="studio-meta">
                        {company.origin_country && <span>{f.region(company.origin_country)}</span>}
                        {company.headquarters && <span>{company.headquarters}</span>}
                      </p>
                      {note && <p className="studio-note">{note}</p>}
                      {company.homepage && <a className="text-link" href={company.homepage} rel="noreferrer" target="_blank">{m.movie.website} <ExternalArrow /></a>}
                    </div>
                    <div>
                      <h3>{m.productions.highlights}</h3>
                      {movies.length ? (
                        <ol className="studio-films">
                          {movies.map((movie) => (
                            <li key={movie.id}>
                              <span>{movieYear(movie.release_date)}</span>
                              <Link href={`/movie/${movie.id}`}>{movie.title}</Link>
                              <b>{rating(movie.vote_average)}</b>
                            </li>
                          ))}
                        </ol>
                      ) : <p className="listing-empty">{m.productions.noHighlights}</p>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : <p className="listing-empty">{m.productions.none}</p>}

        <Pager page={page} total={totalPages} label={m.productions.pages} href={(target) => pageHref(query, target)} />
      </div>
    </main>
  );
}
