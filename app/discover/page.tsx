import type { Metadata } from "next";
import { MovieCard } from "@/components/MovieCard";
import { PageHead } from "@/components/PageHead";
import { Pager } from "@/components/Pager";
import { StatusPanel } from "@/components/StatusPanel";
import { FILM_COUNTRIES, isFilmCountry } from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n";
import { firstSearchParam, parsePageParam, type SearchParam } from "@/lib/search-params";
import { getMoviePage } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/discover", { title: m.discover.title, description: m.discover.intro });
}


type DiscoverProps = {
  searchParams: Promise<{ genre?: SearchParam; country?: SearchParam; sort?: SearchParam; page?: SearchParam }>;
};

const sortValues = ["popularity.desc", "vote_average.desc", "primary_release_date.desc", "revenue.desc"];

export default async function DiscoverPage({ searchParams }: DiscoverProps) {
  const { locale, m, f } = await getI18n();
  const query = await searchParams;
  const genreValue = firstSearchParam(query.genre);
  const genre = /^\d+$/.test(genreValue) ? genreValue : "";
  const countryValue = firstSearchParam(query.country).toUpperCase();
  const country = isFilmCountry(countryValue) ? countryValue : "";
  const sortValue = firstSearchParam(query.sort);
  const sort = sortValues.includes(sortValue) ? sortValue : "popularity.desc";
  const page = parsePageParam(query.page);

  // Genre names come from the bundled copy, which saves a TMDB request per page view.
  const genres = Object.entries(m.genreNames)
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name, locale));
  const countries = FILM_COUNTRIES
    .map((code) => ({ code, name: f.region(code) }))
    .sort((left, right) => left.name.localeCompare(right.name, locale));

  const movies = await getMoviePage("/discover/movie", {
    sort_by: sort,
    with_genres: genre,
    with_origin_country: country,
    page,
    include_adult: false,
    "vote_count.gte": sort === "vote_average.desc" ? 300 : undefined,
  }).catch(() => null);

  if (!movies) {
    return <main className="page-shell"><StatusPanel title={m.discover.error.title} message={m.discover.error.message} /></main>;
  }

  const selectedGenre = genres.find((item) => item.id === genre);
  const countryName = country ? f.region(country) : "";
  const heading = [selectedGenre?.name, countryName && m.discover.fromCountry(countryName)].filter(Boolean).join(" · ");
  const totalPages = Math.min(movies.total_pages, 500);

  return (
    <main className="listing-page">
      <PageHead
        running={m.discover.running}
        meta={m.common.films(f.number(movies.total_results))}
        title={heading || m.discover.title}
        intro={m.discover.intro}
      >
        <form className="filters" action="/discover">
          <label>
            <span>{m.discover.genre}</span>
            <select name="genre" defaultValue={genre}>
              <option value="">{m.discover.allGenres}</option>
              {genres.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>
            <span>{m.discover.country}</span>
            <select name="country" defaultValue={country}>
              <option value="">{m.discover.allCountries}</option>
              {countries.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </label>
          <label>
            <span>{m.discover.sortBy}</span>
            <select name="sort" defaultValue={sort}>
              {sortValues.map((value) => <option key={value} value={value}>{m.discover.sorts[value]}</option>)}
            </select>
          </label>
          <button className="button button-primary" type="submit">{m.discover.apply}</button>
        </form>
      </PageHead>

      <div className="content-shell">
        {movies.results.length ? (
          <>
            <section className="listing-grid" aria-label={m.discover.results}>
              {movies.results.map((movie, index) => <MovieCard key={movie.id} movie={movie} priority={index < 5} />)}
            </section>
            <Pager page={page} total={totalPages} label={m.discover.pages} href={(target) => `/discover?genre=${genre}&country=${country}&sort=${sort}&page=${target}`} />
          </>
        ) : <StatusPanel title={m.discover.empty.title} message={m.discover.empty.message} />}
      </div>
    </main>
  );
}
