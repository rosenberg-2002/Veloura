import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ClampText } from "@/components/ClampText";
import { isFilmCountry } from "@/lib/countries";
import { ExternalArrow } from "@/components/ExternalArrow";
import { ImageViewer } from "@/components/ImageViewer";
import { MovieEncyclopedia } from "@/components/movie/MovieEncyclopedia";
import { StatusPanel } from "@/components/StatusPanel";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { excerpt } from "@/lib/text";
import { getI18n, getLocale } from "@/lib/i18n";
import { ENTRY_POSTER_SIZES, formatRuntime, imageUrl, posterSrcSet, movieYear, rating, TmdbError, tmdbFetch } from "@/lib/tmdb";
import type { CollectionDetails, MovieDetails, WatchProvider } from "@/lib/types";

export const dynamic = "force-dynamic";

type MoviePageProps = {
  params: Promise<{ id: string }>;
};

function parseMovieId(id: string): string | null {
  if (!/^[1-9]\d*$/.test(id)) return null;
  const numericId = Number(id);
  return Number.isSafeInteger(numericId) ? String(numericId) : null;
}

// cache(): generateMetadata and the page share one fetch + JSON parse per request.
const getMovie = cache(async (id: string) => {
  const locale = await getLocale();
  return tmdbFetch<MovieDetails>(`/movie/${id}`, {
    append_to_response: "credits,videos,recommendations,similar,alternative_titles,external_ids,images,keywords,release_dates,reviews,translations,watch/providers",
    // TMDB filters images and videos by `language`; keep English and language-less ones too.
    include_image_language: `${locale},en,null`,
    include_video_language: `${locale},en,null`,
  });
});

async function getCollection(id: number) {
  return tmdbFetch<CollectionDetails>(`/collection/${id}`);
}

function providerNames(...groups: (WatchProvider[] | undefined)[]) {
  return Array.from(new Set(groups.flatMap((group) => group ?? []).map((provider) => provider.provider_name))).join(" · ");
}

/** TMDB leaves untranslated text empty; fall back to the English data already in `translations`. */
function englishFallback(movie: MovieDetails) {
  return movie.translations?.translations.find((translation) => translation.iso_639_1 === "en")?.data;
}

export async function generateMetadata({ params }: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const { m } = await getI18n();
  const movieId = parseMovieId(id);
  if (!movieId) return { title: m.movie.notFound };

  try {
    const movie = await getMovie(movieId);
    const description = excerpt(movie.overview || englishFallback(movie)?.overview || m.movie.metaDescription(movie.title), 160);
    return pageMetadata(`/movie/${movie.id}`, {
      title: movie.title,
      description,
      openGraph: {
        type: "video.movie",
        images: movie.poster_path ? [{ url: imageUrl(movie.poster_path, "w500") ?? "", width: 500, height: 750, alt: movie.title }] : undefined,
      },
      twitter: { card: "summary_large_image", images: movie.backdrop_path ? [imageUrl(movie.backdrop_path, "w1280") ?? ""] : undefined },
    });
  } catch {
    return { title: m.movie.metaFallback };
  }
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const { locale, m, f } = await getI18n();
  const movieId = parseMovieId(id);
  if (!movieId) notFound();

  let movie: MovieDetails;
  try {
    movie = await getMovie(movieId);
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) notFound();
    return <main className="page-shell"><StatusPanel title={m.movie.error.title} message={m.movie.error.message} /></main>;
  }

  const collection = movie.belongs_to_collection
    ? getCollection(movie.belongs_to_collection.id).catch(() => null)
    : null;
  const english = englishFallback(movie);
  const overview = movie.overview || english?.overview || "";
  const imdbId = movie.external_ids?.imdb_id || movie.imdb_id;
  const poster = imageUrl(movie.poster_path, "w500");
  const directors = (movie.credits?.crew ?? []).filter((person) => person.job === "Director");
  const titleSize = movie.title.length > 40 ? "entry-title is-xlong" : movie.title.length > 18 ? "entry-title is-long" : "entry-title";
  const trailer = movie.videos?.results.find((video) => video.site === "YouTube" && video.type === "Trailer" && video.official)
    ?? movie.videos?.results.find((video) => video.site === "YouTube" && video.type === "Trailer");
  const providerRegions = movie["watch/providers"]?.results ?? {};
  const configuredRegion = process.env.TMDB_REGION?.trim().toUpperCase() || "US";
  const regionCode = providerRegions[configuredRegion] ? configuredRegion : providerRegions.US ? "US" : Object.keys(providerRegions)[0];
  const preferredRegion = regionCode ? providerRegions[regionCode] : undefined;
  const watchRows = preferredRegion
    ? [
        { label: m.movie.stream, names: providerNames(preferredRegion.flatrate, preferredRegion.free, preferredRegion.ads) },
        { label: m.movie.rent, names: providerNames(preferredRegion.rent) },
        { label: m.movie.buy, names: providerNames(preferredRegion.buy) },
      ].filter((row) => row.names)
    : [];
  const releaseGroups = movie.release_dates?.results ?? [];
  const certificate = (releaseGroups.find((group) => group.iso_3166_1 === (regionCode ?? configuredRegion))
    ?? releaseGroups.find((group) => group.iso_3166_1 === "US"))
    ?.release_dates.find((release) => release.certification)?.certification;
  const countryCodes = movie.production_countries.map((country) => country.iso_3166_1);
  const genreNames = movie.genres.map((genre) => genre.name).join(" / ");

  return (
    <main className="movie-detail">
      <JsonLd data={{
        "@type": "Movie",
        name: movie.title,
        alternateName: movie.original_title !== movie.title ? movie.original_title : undefined,
        url: siteUrl(`/movie/${movie.id}`, locale),
        image: poster ?? undefined,
        description: overview || undefined,
        datePublished: movie.release_date || undefined,
        duration: movie.runtime ? `PT${Math.floor(movie.runtime / 60)}H${movie.runtime % 60}M` : undefined,
        genre: movie.genres.map((genre) => genre.name),
        inLanguage: movie.original_language,
        director: directors.map((person) => ({ "@type": "Person", name: person.name, url: siteUrl(`/person/${person.id}`, locale) })),
        actor: (movie.credits?.cast ?? []).slice(0, 10).map((person) => ({ "@type": "Person", name: person.name, url: siteUrl(`/person/${person.id}`, locale) })),
        sameAs: [imdbId && `https://www.imdb.com/title/${imdbId}/`, movie.external_ids?.wikidata_id && `https://www.wikidata.org/wiki/${movie.external_ids.wikidata_id}`, `https://www.themoviedb.org/movie/${movie.id}`].filter(Boolean),
      }} />
      <header className="entry content-shell">
        <div className="entry-running">
          <span>No. {movie.id}{genreNames && <> · {genreNames}</>}</span>
          {movie.release_date && <span>{m.movie.released} <time dateTime={movie.release_date}>{f.date(movie.release_date)}</time>{certificate && <> · {certificate}</>}</span>}
        </div>

        <div className="entry-grid">
          <div className="entry-main">
            <h1 className={titleSize}>{movie.title}</h1>
            {movie.original_title !== movie.title && <p className="entry-original" lang={movie.original_language}>{movie.original_title}</p>}

            <p className="entry-data">
              {directors.length > 0 && (
                <span>
                  <abbr title={m.movie.directedBy}>{m.movie.dir}</abbr>{" "}
                  {directors.map((person, index) => (
                    <span key={person.credit_id ?? person.id}>{index > 0 && ", "}<Link href={`/person/${person.id}`}>{person.name}</Link></span>
                  ))}
                </span>
              )}
              {countryCodes.length > 0 && (
                <span>
                  {countryCodes.map((code, index) => (
                    <span key={code}>
                      {index > 0 && ", "}
                      {isFilmCountry(code) ? <Link href={`/discover?country=${code}`} title={f.region(code)}>{code}</Link> : <abbr title={f.region(code)}>{code}</abbr>}
                    </span>
                  ))}
                </span>
              )}
              <span>{movieYear(movie.release_date)}</span>
              <span>{formatRuntime(movie.runtime, m.common)}</span>
              {movie.original_language && <span>{f.language(movie.original_language)}</span>}
            </p>

            <ClampText className="entry-synopsis" text={overview || m.movie.noSynopsis} labels={{ more: m.common.more, less: m.common.less }} />

            {watchRows.length > 0 && preferredRegion && (
              <section className="entry-watch" aria-labelledby="entry-watch-title">
                <p className="entry-watch-caption">
                  <span id="entry-watch-title">{m.movie.whereToWatch} · {regionCode}</span>
                  <a href={preferredRegion.link} target="_blank" rel="noreferrer">{m.movie.allOptions} <ExternalArrow /></a>
                </p>
                <dl>
                  {watchRows.map((row) => (
                    <div key={row.label}><dt>{row.label}</dt><dd>{row.names}</dd></div>
                  ))}
                </dl>
              </section>
            )}

            <div className="entry-actions">
              {trailer && (
                <a className="button button-primary" href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">{m.movie.trailer}</a>
              )}
              <a className="button button-ghost" href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noreferrer">{m.movie.viewOnTmdb}</a>
            </div>

            <p className="entry-review">
              <span>{m.movie.reviewOn}</span>
              {imdbId && <a href={`https://www.imdb.com/title/${imdbId}/`} target="_blank" rel="noreferrer">IMDb <ExternalArrow /></a>}
              {/* Rotten Tomatoes has no TMDB id mapping, so search by the English title. */}
              <a href={`https://www.rottentomatoes.com/search?search=${encodeURIComponent(english?.title || movie.original_title || movie.title)}`} target="_blank" rel="noreferrer">Rotten Tomatoes <ExternalArrow /></a>
              <a href={`https://letterboxd.com/tmdb/${movie.id}/`} target="_blank" rel="noreferrer">Letterboxd <ExternalArrow /></a>
            </p>
          </div>

          <aside className="entry-side">
            {poster
              ? (
                <a className="entry-poster-link" href={imageUrl(movie.poster_path, "original") ?? poster} data-viewer="posters" target="_blank" rel="noreferrer">
                  <img className="entry-poster" src={poster} srcSet={posterSrcSet(movie.poster_path)} sizes={ENTRY_POSTER_SIZES} alt={movie.title} width={500} height={750} fetchPriority="high" />
                </a>
              )
              : <div className="entry-poster entry-poster-empty"><span>{movie.title}</span></div>}
            <dl className="entry-score">
              <div><dt>{m.common.score}</dt><dd>{rating(movie.vote_average)}<small>/10</small></dd></div>
              <div><dt>{m.common.votes}</dt><dd>{f.number(movie.vote_count)}</dd></div>
            </dl>
          </aside>
        </div>
      </header>

      <MovieEncyclopedia movie={movie} collection={collection} />
      <ImageViewer labels={m.viewer} />
    </main>
  );
}
