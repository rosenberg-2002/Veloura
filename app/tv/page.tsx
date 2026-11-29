import type { Metadata } from "next";
import { MovieCard, tvAsCard } from "@/components/MovieCard";
import { PageHead } from "@/components/PageHead";
import { Pager } from "@/components/Pager";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { FILM_COUNTRIES, isFilmCountry } from "@/lib/countries";
import { getI18n } from "@/lib/i18n";
import { firstSearchParam, parsePageParam, type SearchParam } from "@/lib/search-params";
import { tmdbFetch } from "@/lib/tmdb";
import type { TvPageResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

type TvListProps = {
  searchParams: Promise<{ genre?: SearchParam; country?: SearchParam; sort?: SearchParam; page?: SearchParam }>;
};

const sortValues = ["popularity.desc", "vote_average.desc", "first_air_date.desc"];
// TMDB's TV genre ids; names come from the movie list plus the TV-only ones in messages.
const TV_GENRES = [10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764, 10765, 10766, 10767, 10768, 37];

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/tv", { title: m.tv.title, description: m.tv.intro });
}

export default async function TvListPage({ searchParams }: TvListProps) {
  const { locale, m, f } = await getI18n();
  const query = await searchParams;
  const genreValue = firstSearchParam(query.genre);
  const genre = TV_GENRES.includes(Number(genreValue)) ? genreValue : "";
  const countryValue = firstSearchParam(query.country).toUpperCase();
  const country = isFilmCountry(countryValue) ? countryValue : "";
  const sortValue = firstSearchParam(query.sort);
  const sort = sortValues.includes(sortValue) ? sortValue : "popularity.desc";
  const page = parsePageParam(query.page);

  const genreNames = { ...m.genreNames, ...m.tv.genreNames };
  const genres = TV_GENRES
    .map((id) => ({ id: String(id), name: genreNames[id] ?? "" }))
    .sort((left, right) => left.name.localeCompare(right.name, locale));
  const countries = FILM_COUNTRIES
    .map((code) => ({ code, name: f.region(code) }))
    .sort((left, right) => left.name.localeCompare(right.name, locale));

  const shows = await tmdbFetch<TvPageResponse>("/discover/tv", {
    sort_by: sort,
    with_genres: genre,
    with_origin_country: country,
    page,
    include_adult: false,
    "vote_count.gte": sort === "vote_average.desc" ? 200 : undefined,
    // Newest first would otherwise open on announced shows that have not aired.
    "first_air_date.lte": sort === "first_air_date.desc" ? new Date().toISOString().slice(0, 10) : undefined,
  }).catch(() => null);

  if (!shows) {
    return <main className="page-shell"><StatusPanel title={m.tv.error.title} message={m.tv.error.message} /></main>;
  }

  const selectedGenre = genres.find((item) => item.id === genre);
  const heading = [selectedGenre?.name, country && m.tv.fromCountry(f.region(country))].filter(Boolean).join(" · ");

  return (
    <main className="listing-page">
      <PageHead running={m.tv.running} meta={m.tv.shows(f.number(shows.total_results))} title={heading || m.tv.title} intro={m.tv.intro}>
        <form className="filters" action="/tv">
          <label>
            <span>{m.tv.genre}</span>
            <select name="genre" defaultValue={genre}>
              <option value="">{m.tv.allGenres}</option>
              {genres.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>
            <span>{m.tv.country}</span>
            <select name="country" defaultValue={country}>
              <option value="">{m.tv.allCountries}</option>
              {countries.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </label>
          <label>
            <span>{m.tv.sortBy}</span>
            <select name="sort" defaultValue={sort}>
              {sortValues.map((value) => <option key={value} value={value}>{m.tv.sorts[value]}</option>)}
            </select>
          </label>
          <button className="button button-primary" type="submit">{m.tv.apply}</button>
        </form>
      </PageHead>

      <div className="content-shell">
        {shows.results.length ? (
          <>
            <section className="listing-grid" aria-label={m.tv.results}>
              {shows.results.map((show, index) => <MovieCard key={show.id} movie={tvAsCard(show)} kind="tv" priority={index < 5} />)}
            </section>
            <Pager page={page} total={Math.min(shows.total_pages, 500)} label={m.tv.pages} href={(target) => `/tv?genre=${genre}&country=${country}&sort=${sort}&page=${target}`} />
          </>
        ) : <StatusPanel title={m.tv.empty.title} message={m.tv.empty.message} />}
      </div>
    </main>
  );
}
