import type { Metadata } from "next";
import Link from "next/link";
import { HERO_IMAGE_SIZES } from "@/components/AwardsHero";
import { ClampText } from "@/components/ClampText";
import { MovieRail } from "@/components/MovieRail";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n";
import { getMoviePage, imageUrl, movieGenres, movieYear, rating, tmdbFetch } from "@/lib/tmdb";
import type { MovieDetails, MoviePageResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/", { description: m.site.description });
}


type Videos = NonNullable<MovieDetails["videos"]>;

export default async function HomePage() {
  const { locale, m, f } = await getI18n();
  const leadOf = (list: MoviePageResponse) => list.results.find((movie) => movie.backdrop_path) ?? list.results[0];
  const trendingRequest = getMoviePage("/trending/movie/week");
  // The trailer only needs the lead film, so fetch it as soon as trending arrives, alongside the other lists.
  // A missing trailer just hides the button.
  const videosRequest = trendingRequest
    .then((list) => { const film = leadOf(list); return film ? tmdbFetch<Videos>(`/movie/${film.id}/videos`, { include_video_language: `${locale},en,null` }) : null; })
    .catch(() => null);
  const pagesRequest = Promise.all([
    trendingRequest,
    getMoviePage("/movie/upcoming", { region: "US" }),
    getMoviePage("/movie/popular"),
    getMoviePage("/movie/top_rated"),
    getMoviePage("/movie/now_playing", { region: "US" }),
  ]).catch(() => null);
  const [pages, videos] = await Promise.all([pagesRequest, videosRequest]);

  if (!pages) {
    return <main className="page-shell"><StatusPanel title={m.home.unreachable.title} message={m.home.unreachable.message} /></main>;
  }

  const [trending, upcoming, popular, topRated, nowPlaying] = pages;
  const lead = leadOf(trending);

  if (!lead) {
    return <main className="page-shell"><StatusPanel title={m.home.empty.title} message={m.home.empty.message} /></main>;
  }

  const trailer = videos?.results.find((video) => video.site === "YouTube" && video.type === "Trailer");
  // Let the browser pick a backdrop that matches the screen; w1280 alone pixelates on wide displays.
  const backdropSet = lead.backdrop_path
    ? `${imageUrl(lead.backdrop_path, "w780")} 780w, ${imageUrl(lead.backdrop_path, "w1280")} 1280w, ${imageUrl(lead.backdrop_path, "original")} 2560w`
    : null;
  const genres = movieGenres(lead.genre_ids, m.genreNames, 3);
  const titleSize = lead.title.length > 40 ? "entry-title is-xlong" : lead.title.length > 18 ? "entry-title is-long" : "entry-title";
  const alsoTrending = trending.results.filter((movie) => movie.id !== lead.id).slice(0, 4);
  const today = new Date().toISOString().slice(0, 10);
  const comingSoon = upcoming.results
    .filter((movie) => movie.release_date && movie.release_date >= today)
    .sort((left, right) => (left.release_date ?? "").localeCompare(right.release_date ?? ""));

  return (
    <main className="movie-detail">
      <section className="hero-feature">
        {backdropSet && (
          <img
            className="hero-feature-image"
            src={imageUrl(lead.backdrop_path, "w1280") ?? undefined}
            srcSet={backdropSet}
            sizes={HERO_IMAGE_SIZES}
            alt=""
            fetchPriority="high"
          />
        )}
        <div className="hero-feature-inner content-shell">
          <div className="entry-running">
            <span>{m.home.running} · {m.home.number(1)}</span>
            {lead.release_date && <span>{m.home.releases} <time dateTime={lead.release_date}>{f.date(lead.release_date)}</time></span>}
          </div>
          <div className="hero-feature-grid">
            <div>
              <h1 className={titleSize}>{lead.title}</h1>
              <p className="entry-data">
                <span>{movieYear(lead.release_date)}</span>
                {genres.map((genre) => <span key={genre}>{genre}</span>)}
                <span><span className="entry-data-label">{m.common.score}</span> {rating(lead.vote_average)}</span>
              </p>
              <ClampText className="entry-synopsis" text={lead.overview || m.home.fallbackOverview} labels={{ more: m.common.more, less: m.common.less }} />
              <div className="entry-actions">
                {trailer && <a className="button button-primary" href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">{m.movie.trailer}</a>}
                <Link className={trailer ? "button button-ghost" : "button button-primary"} href={`/movie/${lead.id}`}>{m.home.explore}</Link>
              </div>
            </div>
            {alsoTrending.length > 0 && (
              <aside className="hero-feature-list" aria-labelledby="also-trending">
                <h2 id="also-trending">{m.home.alsoTrending}</h2>
                <ol>
                  {alsoTrending.map((movie, index) => (
                    <li key={movie.id}>
                      <span>{index + 2}</span>
                      <Link href={`/movie/${movie.id}`}>{movie.title}</Link>
                      <small>{movieYear(movie.release_date)}</small>
                    </li>
                  ))}
                </ol>
              </aside>
            )}
          </div>
        </div>
      </section>

      <div className="content-shell rails">
        <MovieRail title={m.home.comingSoon} movies={comingSoon} href="/discover?sort=primary_release_date.desc" showDate />
        <MovieRail title={m.home.rails.trending} movies={trending.results.filter((movie) => movie.id !== lead.id)} href="/discover?sort=popularity.desc" />
        <MovieRail title={m.home.rails.nowPlaying} movies={nowPlaying.results} href="/discover?sort=primary_release_date.desc" />
        <MovieRail title={m.home.rails.popular} movies={popular.results} href="/discover?sort=popularity.desc" />
        <MovieRail title={m.home.rails.topRated} movies={topRated.results} href="/discover?sort=vote_average.desc" />
      </div>
    </main>
  );
}
