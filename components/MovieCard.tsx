import Link from "next/link";
import { getI18n } from "@/lib/i18n";
import { imageUrl, movieGenres, movieYear, posterSrcSet, rating } from "@/lib/tmdb";
import type { MovieSummary, TvSummary } from "@/lib/types";

/** TV listings reuse the film card; this maps a show onto the fields the card reads. */
export function tvAsCard(show: TvSummary): MovieSummary {
  return { ...show, title: show.name, release_date: show.first_air_date };
}

type MovieCardProps = {
  movie: MovieSummary;
  kind?: "movie" | "tv";
  priority?: boolean;
  /** Show the full release date instead of the year (upcoming films). */
  showDate?: boolean;
};

/** A programme listing: poster, title, then year (or date), genres and score in one tabular line. */
export async function MovieCard({ movie, kind = "movie", priority = false, showDate = false }: MovieCardProps) {
  const { m, f } = await getI18n();
  const poster = imageUrl(movie.poster_path, "w342");
  const genres = movieGenres(movie.genre_ids, kind === "tv" ? { ...m.genreNames, ...m.tv.genreNames } : m.genreNames);

  return (
    <article className="film-card">
      <Link href={`/${kind}/${movie.id}`}>
        <div className="film-card-poster">
          {poster
            ? <img src={poster} srcSet={posterSrcSet(movie.poster_path)} sizes="(max-width: 560px) 46vw, 190px" alt="" width={342} height={513} loading={priority ? "eager" : "lazy"} />
            : <span>{movie.title}</span>}
        </div>
        <h3>{movie.title}</h3>
        {showDate && movie.release_date
          ? <p className="film-card-date"><time dateTime={movie.release_date}>{f.date(movie.release_date)}</time></p>
          : null}
        <p>
          {!showDate && <span>{movieYear(movie.release_date)}</span>}
          {genres.length > 0 && <span>{genres.join(", ")}</span>}
          {!showDate && <b>{rating(movie.vote_average)}</b>}
        </p>
      </Link>
    </article>
  );
}
