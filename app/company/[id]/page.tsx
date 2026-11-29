import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ClampText } from "@/components/ClampText";
import { ExternalArrow } from "@/components/ExternalArrow";
import { MovieCard } from "@/components/MovieCard";
import { PageHead } from "@/components/PageHead";
import { Pager } from "@/components/Pager";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { excerpt } from "@/lib/text";
import { getI18n } from "@/lib/i18n";
import { firstSearchParam, parsePageParam, type SearchParam } from "@/lib/search-params";
import { getMoviePage, imageUrl, TmdbError, tmdbFetch } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

type CompanyDetails = {
  id: number;
  name: string;
  description: string;
  headquarters: string;
  homepage: string;
  logo_path: string | null;
  origin_country: string;
  parent_company: { id: number; name: string } | null;
};

type CompanyPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sort?: SearchParam; page?: SearchParam }>;
};

const sortValues = ["popularity.desc", "primary_release_date.desc", "vote_average.desc", "revenue.desc"];

const getCompany = cache((id: string) => tmdbFetch<CompanyDetails>(`/company/${id}`));

/** Short label for a homepage link; TMDB homepages are free text, so fall back to the raw value. */
function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export async function generateMetadata({ params }: CompanyPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) return {};
  try {
    const company = await getCompany(id);
    return pageMetadata(`/company/${company.id}`, { title: company.name, description: company.description ? excerpt(company.description, 160) : undefined });
  } catch {
    return {};
  }
}

export default async function CompanyPage({ params, searchParams }: CompanyPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const { m, f } = await getI18n();
  if (!/^[1-9]\d*$/.test(id)) notFound();

  const sortValue = firstSearchParam(query.sort);
  const sort = sortValues.includes(sortValue) ? sortValue : "popularity.desc";
  const page = parsePageParam(query.page);

  // The film list only needs the id from the URL, so it runs alongside the company lookup.
  const moviesRequest = getMoviePage("/discover/movie", {
    with_companies: id,
    sort_by: sort,
    page,
    include_adult: false,
    "vote_count.gte": sort === "vote_average.desc" ? 50 : undefined,
  }).catch(() => null);

  let company: CompanyDetails;
  try {
    company = await getCompany(id);
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) {
      return <main className="page-shell"><StatusPanel title={m.company.notFound.title} message={m.company.notFound.message} /></main>;
    }
    return <main className="page-shell"><StatusPanel title={m.company.error.title} message={m.company.error.message} /></main>;
  }

  const movies = await moviesRequest;

  const logo = imageUrl(company.logo_path, "w300");
  const totalPages = Math.min(movies?.total_pages ?? 0, 500);

  return (
    <main className="listing-page">
      <PageHead
        running={`${m.company.running} · No. ${company.id}`}
        meta={movies ? m.company.films(f.number(movies.total_results)) : undefined}
        title={company.name}
      >
        <div className="company-head">
          {/* Logos are mostly dark on transparent, so they sit on a fixed light plate in both themes. */}
          {logo && <span className="studio-logo company-logo"><img src={logo} alt={company.name} /></span>}
          <dl className="fact-grid">
            {company.origin_country && <div><dt>{m.company.country}</dt><dd><Link href={`/discover?country=${company.origin_country}`}>{f.region(company.origin_country)}</Link></dd></div>}
            {company.headquarters && <div><dt>{m.company.headquarters}</dt><dd>{company.headquarters}</dd></div>}
            {company.parent_company && <div><dt>{m.company.parent}</dt><dd><Link href={`/company/${company.parent_company.id}`}>{company.parent_company.name}</Link></dd></div>}
            {company.homepage && <div><dt>{m.company.website}</dt><dd><a href={company.homepage} target="_blank" rel="noreferrer">{hostname(company.homepage)} <ExternalArrow /></a></dd></div>}
          </dl>
        </div>
        {company.description && <ClampText className="page-intro" text={company.description} labels={{ more: m.common.more, less: m.common.less }} />}
        <form className="filters" action={`/company/${company.id}`}>
          <label>
            <span>{m.company.sortBy}</span>
            <select name="sort" defaultValue={sort}>
              {sortValues.map((value) => <option key={value} value={value}>{m.discover.sorts[value]}</option>)}
            </select>
          </label>
          <button className="button button-primary" type="submit">{m.company.apply}</button>
        </form>
      </PageHead>

      <div className="content-shell">
        {movies?.results.length ? (
          <>
            <section className="listing-grid" aria-label={m.company.filmsTitle}>
              {movies.results.map((movie, index) => <MovieCard key={movie.id} movie={movie} priority={index < 5} />)}
            </section>
            <Pager page={page} total={totalPages} label={m.company.pages} href={(target) => `/company/${company.id}?sort=${sort}&page=${target}`} />
          </>
        ) : <p className="listing-empty">{m.company.noFilms}</p>}
      </div>
    </main>
  );
}
