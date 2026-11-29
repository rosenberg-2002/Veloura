import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { ClampText } from "@/components/ClampText";
import { ExternalArrow } from "@/components/ExternalArrow";
import { ImageViewer } from "@/components/ImageViewer";
import { MovieRail } from "@/components/MovieRail";
import { tvAsCard } from "@/components/MovieCard";
import { ProgrammeIndex } from "@/components/movie/ProgrammeIndex";
import { StatusPanel } from "@/components/StatusPanel";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { excerpt } from "@/lib/text";
import { TitleAwards, TitleAwardsLoading } from "@/components/TitleAwards";
import { isFilmCountry } from "@/lib/countries";
import { getI18n, getLocale } from "@/lib/i18n";
import { ENTRY_POSTER_SIZES, imageUrl, movieYear, posterSrcSet, rating, TmdbError, tmdbFetch } from "@/lib/tmdb";
import type { ImageAsset, TvDetails } from "@/lib/types";
import { isQid } from "@/lib/wikidata";

export const dynamic = "force-dynamic";

type TvPageProps = { params: Promise<{ id: string }> };

function parseId(id: string): string | null {
  return /^[1-9]\d{0,9}$/.test(id) ? id : null;
}

const getShow = cache(async (id: string) => {
  const locale = await getLocale();
  return tmdbFetch<TvDetails>(`/tv/${id}`, {
    append_to_response: "credits,videos,images,external_ids,recommendations,similar,content_ratings,translations",
    include_image_language: `${locale},en,null`,
    include_video_language: `${locale},en,null`,
  });
});

function englishFallback(show: TvDetails) {
  return show.translations?.translations.find((translation) => translation.iso_639_1 === "en")?.data;
}

export async function generateMetadata({ params }: TvPageProps): Promise<Metadata> {
  const { id } = await params;
  const { m } = await getI18n();
  const showId = parseId(id);
  if (!showId) return { title: m.tv.notFound };
  try {
    const show = await getShow(showId);
    const description = excerpt(show.overview || englishFallback(show)?.overview || m.tv.metaDescription(show.name), 160);
    return pageMetadata(`/tv/${show.id}`, {
      title: show.name,
      description,
      openGraph: {
        type: "video.tv_show",
        images: show.poster_path ? [{ url: imageUrl(show.poster_path, "w500") ?? "", width: 500, height: 750, alt: show.name }] : undefined,
      },
      twitter: { card: "summary_large_image", images: show.backdrop_path ? [imageUrl(show.backdrop_path, "w1280") ?? ""] : undefined },
    });
  } catch {
    return { title: m.tv.metaFallback };
  }
}

function Gallery({ title, images, group, size, visible, more }: { title: string; images: ImageAsset[]; group: string; size: string; visible: number; more: (count: number) => string }) {
  if (!images.length) return null;
  const links = (list: ImageAsset[]) => list.map((image) => (
    <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer={group} data-size={`${image.width} × ${image.height}`}>
      <img src={imageUrl(image.file_path, size) ?? ""} alt="" loading="lazy" />
    </a>
  ));
  const className = group === "backdrops" ? "backdrop-gallery" : "poster-gallery";
  return (
    <div className="gallery-block">
      <h3>{title} <span>{images.length}</span></h3>
      <div className={className}>{links(images.slice(0, visible))}</div>
      {images.length > visible && (
        <details className="data-disclosure gallery-disclosure">
          <summary>{more(images.length - visible)} <span>+</span></summary>
          <div className={`${className} expanded-media`}>{links(images.slice(visible))}</div>
        </details>
      )}
    </div>
  );
}

export default async function TvShowPage({ params }: TvPageProps) {
  const { id } = await params;
  const { locale, m, f } = await getI18n();
  const showId = parseId(id);
  if (!showId) notFound();

  let show: TvDetails;
  try {
    show = await getShow(showId);
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) notFound();
    return <main className="page-shell"><StatusPanel title={m.tv.showError.title} message={m.tv.showError.message} /></main>;
  }

  const english = englishFallback(show);
  const overview = show.overview || english?.overview || "";
  const poster = imageUrl(show.poster_path, "w500");
  const imdbId = show.external_ids?.imdb_id;
  const wikidataRaw = show.external_ids?.wikidata_id;
  const wikidataId = isQid(wikidataRaw) ? wikidataRaw : null;
  const titleSize = show.name.length > 40 ? "entry-title is-xlong" : show.name.length > 18 ? "entry-title is-long" : "entry-title";
  const genreNames = show.genres.map((genre) => genre.name).join(" / ");
  const ended = show.status === "Ended" || show.status === "Canceled";
  const years = show.first_air_date ? `${movieYear(show.first_air_date)}–${ended ? movieYear(show.last_air_date) : ""}` : "";
  const certificate = (show.content_ratings?.results.find((item) => item.iso_3166_1 === "US") ?? show.content_ratings?.results[0])?.rating;
  const trailer = show.videos?.results.find((video) => video.site === "YouTube" && video.type === "Trailer");
  // TMDB lists specials as season 0, first; they read better after the numbered seasons.
  const seasons = [...show.seasons].sort((a, b) => (a.season_number || 999) - (b.season_number || 999));
  const cast = show.credits?.cast ?? [];
  const backdrops = show.images?.backdrops ?? [];
  const posters = show.images?.posters ?? [];
  const countries = show.origin_country ?? [];

  return (
    <main className="movie-detail">
      <JsonLd data={{
        "@type": "TVSeries",
        name: show.name,
        alternateName: show.original_name && show.original_name !== show.name ? show.original_name : undefined,
        url: siteUrl(`/tv/${show.id}`, locale),
        image: poster ?? undefined,
        description: overview || undefined,
        startDate: show.first_air_date || undefined,
        endDate: ended ? show.last_air_date || undefined : undefined,
        numberOfSeasons: show.number_of_seasons,
        numberOfEpisodes: show.number_of_episodes,
        genre: show.genres.map((genre) => genre.name),
        creator: show.created_by.map((person) => ({ "@type": "Person", name: person.name, url: siteUrl(`/person/${person.id}`, locale) })),
        actor: cast.slice(0, 10).map((person) => ({ "@type": "Person", name: person.name, url: siteUrl(`/person/${person.id}`, locale) })),
        sameAs: [imdbId && `https://www.imdb.com/title/${imdbId}/`, wikidataId && `https://www.wikidata.org/wiki/${wikidataId}`, `https://www.themoviedb.org/tv/${show.id}`].filter(Boolean),
      }} />
      <header className="entry content-shell">
        <div className="entry-running">
          <span>No. {show.id}{genreNames && <> · {genreNames}</>}</span>
          {show.first_air_date && <span>{m.tv.firstAired} <time dateTime={show.first_air_date}>{f.date(show.first_air_date)}</time>{certificate && <> · {certificate}</>}</span>}
        </div>

        <div className="entry-grid">
          <div className="entry-main">
            <h1 className={titleSize}>{show.name}</h1>
            {show.original_name && show.original_name !== show.name && <p className="entry-original" lang={show.original_language}>{show.original_name}</p>}

            <p className="entry-data">
              {show.created_by.length > 0 && (
                <span>
                  <abbr title={m.tv.createdBy}>{m.tv.createdBy}</abbr>{" "}
                  {show.created_by.map((person, index) => (
                    <span key={person.id}>{index > 0 && ", "}<Link href={`/person/${person.id}`}>{person.name}</Link></span>
                  ))}
                </span>
              )}
              {countries.length > 0 && (
                <span>
                  {countries.map((code, index) => (
                    <span key={code}>
                      {index > 0 && ", "}
                      {isFilmCountry(code) ? <Link href={`/tv?country=${code}`} title={f.region(code)}>{code}</Link> : <abbr title={f.region(code)}>{code}</abbr>}
                    </span>
                  ))}
                </span>
              )}
              {years && <span>{years}</span>}
              <span>{m.tv.seasons(show.number_of_seasons)}</span>
              <span>{m.tv.episodes(show.number_of_episodes)}</span>
              {(show.episode_run_time[0] ?? 0) > 0 && <span>{m.tv.perEpisode(show.episode_run_time[0])}</span>}
            </p>

            <ClampText className="entry-synopsis" text={overview || m.tv.noSynopsis} labels={{ more: m.common.more, less: m.common.less }} />

            <div className="entry-actions">
              {trailer && <a className="button button-primary" href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">{m.movie.trailer}</a>}
              <a className="button button-ghost" href={`https://www.themoviedb.org/tv/${show.id}`} target="_blank" rel="noreferrer">{m.movie.viewOnTmdb}</a>
            </div>

            <p className="entry-review">
              <span>{m.movie.reviewOn}</span>
              {imdbId && <a href={`https://www.imdb.com/title/${imdbId}/`} target="_blank" rel="noreferrer">IMDb <ExternalArrow /></a>}
              <a href={`https://www.rottentomatoes.com/search?search=${encodeURIComponent(english?.name || show.original_name || show.name)}`} target="_blank" rel="noreferrer">Rotten Tomatoes <ExternalArrow /></a>
            </p>
          </div>

          <aside className="entry-side">
            {poster
              ? (
                <a className="entry-poster-link" href={imageUrl(show.poster_path, "original") ?? poster} data-viewer="posters" target="_blank" rel="noreferrer">
                  <img className="entry-poster" src={poster} srcSet={posterSrcSet(show.poster_path)} sizes={ENTRY_POSTER_SIZES} alt={show.name} width={500} height={750} fetchPriority="high" />
                </a>
              )
              : <div className="entry-poster entry-poster-empty"><span>{show.name}</span></div>}
            <dl className="entry-score">
              <div><dt>{m.common.score}</dt><dd>{rating(show.vote_average)}<small>/10</small></dd></div>
              <div><dt>{m.common.votes}</dt><dd>{f.number(show.vote_count)}</dd></div>
            </dl>
          </aside>
        </div>
      </header>

      <div className="content-shell encyclopedia">
        <ProgrammeIndex label={m.tv.indexLabel} items={[
          ...(seasons.length > 0 ? [{ id: "seasons", label: m.tv.index.seasons }] : []),
          ...(wikidataId ? [{ id: "awards", label: m.tv.index.awards }] : []),
          ...(cast.length > 0 ? [{ id: "cast", label: m.tv.index.cast }] : []),
          ...(backdrops.length > 0 || posters.length > 0 ? [{ id: "artwork", label: m.tv.index.artwork }] : []),
        ]} />

        <div className="reference-layout" id="seasons">
          <article className="reference-main">
            <section className="reference-section">
              <div className="reference-heading">
                <div><h2>{m.tv.seasonsTitle}</h2></div>
                <span>{m.tv.episodes(show.number_of_episodes)}</span>
              </div>
              <ol className="season-list">
                {seasons.map((season) => (
                  <li key={season.id}>
                    <div className="season-poster">
                      {season.poster_path
                        ? <a href={imageUrl(season.poster_path, "original") ?? "#"} data-viewer="seasons" target="_blank" rel="noreferrer"><img src={imageUrl(season.poster_path, "w185") ?? ""} alt="" loading="lazy" /></a>
                        : <span aria-hidden="true">{season.season_number}</span>}
                    </div>
                    <div>
                      <h3>{season.name}</h3>
                      <p className="season-meta">
                        {season.air_date && <span>{movieYear(season.air_date)}</span>}
                        <span>{m.tv.episodes(season.episode_count)}</span>
                      </p>
                      {season.overview && <p className="season-overview">{season.overview}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </article>

          <aside className="reference-sidebar" aria-labelledby="glance-title">
            <h2 id="glance-title">{m.movie.atAGlance}</h2>
            <dl>
              <dt>{m.movie.status}</dt><dd>{m.tv.statuses[show.status] ?? show.status}</dd>
              {show.networks.length > 0 && <><dt>{m.tv.networks}</dt><dd>{show.networks.map((network) => network.name).join(", ")}</dd></>}
              {show.first_air_date && <><dt>{m.tv.firstAired}</dt><dd>{f.date(show.first_air_date)}</dd></>}
              {ended && show.last_air_date && <><dt>{m.tv.lastAired}</dt><dd>{f.date(show.last_air_date)}</dd></>}
              <dt>{m.movie.originalLanguage}</dt><dd>{f.language(show.original_language)}</dd>
              {countries.length > 0 && <><dt>{m.movie.countryOfOrigin}</dt><dd>{countries.map(f.region).join(", ")}</dd></>}
              {show.production_companies.length > 0 && (
                <><dt>{m.movie.companies}</dt><dd>{show.production_companies.map((company, index) => (
                  <span key={company.id}>{index > 0 && ", "}<Link href={`/company/${company.id}`}>{company.name}</Link></span>
                ))}</dd></>
              )}
              <dt>{m.movie.tmdbId}</dt><dd>{show.id}</dd>
              {imdbId && <><dt>{m.movie.imdbId}</dt><dd>{imdbId}</dd></>}
            </dl>
            {show.homepage && <div className="external-links"><a href={show.homepage} target="_blank" rel="noreferrer">{m.movie.website} <ExternalArrow /></a></div>}
          </aside>
        </div>

        {wikidataId && (
          <Suspense fallback={<TitleAwardsLoading />}>
            <TitleAwards qid={wikidataId} />
          </Suspense>
        )}

        {cast.length > 0 && (
          <section className="reference-section" id="cast">
            <div className="reference-heading">
              <div><h2>{m.movie.cast}</h2></div>
              <span>{m.movie.credits(cast.length)}</span>
            </div>
            <div className="full-cast-grid">
              {cast.slice(0, 12).map((person) => {
                const portrait = imageUrl(person.profile_path, "w342");
                return (
                  <Link className="full-cast-card" href={`/person/${person.id}`} key={person.credit_id ?? person.id}>
                    <div>{portrait ? <img src={portrait} alt="" loading="lazy" /> : <span aria-hidden="true">{person.name.slice(0, 1)}</span>}</div>
                    <h3>{person.name}</h3>
                    <p>{person.character || m.movie.unspecifiedRole}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {(backdrops.length > 0 || posters.length > 0) && (
          <section className="reference-section" id="artwork">
            <div className="reference-heading">
              <div><h2>{m.tv.artwork}</h2></div>
              <span>{m.movie.artworkCount(backdrops.length + posters.length)}</span>
            </div>
            <Gallery title={m.movie.backdrops} images={backdrops} group="backdrops" size="w780" visible={8} more={m.movie.more} />
            <Gallery title={m.movie.posters} images={posters} group="posters" size="w342" visible={16} more={m.movie.more} />
          </section>
        )}

        <MovieRail title={m.tv.similar} movies={(show.similar?.results ?? []).map(tvAsCard)} href="/tv" kind="tv" />
        <MovieRail title={m.tv.recommended} movies={(show.recommendations?.results ?? []).map(tvAsCard)} href="/tv" kind="tv" />
      </div>
      <ImageViewer labels={m.viewer} />
    </main>
  );
}
