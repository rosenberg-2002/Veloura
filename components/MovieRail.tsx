import Link from "next/link";
import { getI18n } from "@/lib/i18n";
import type { MovieSummary } from "@/lib/types";
import { MovieCard } from "./MovieCard";

type MovieRailProps = {
  title: string;
  movies: MovieSummary[];
  href?: string;
  priorityCount?: number;
  showDate?: boolean;
  kind?: "movie" | "tv";
};

export async function MovieRail({ title, movies, href = "/discover", priorityCount = 0, showDate = false, kind = "movie" }: MovieRailProps) {
  if (!movies.length) return null;
  const { m } = await getI18n();

  return (
    <section className="rail">
      <div className="rail-head">
        <h2>{title}</h2>
        <Link className="text-link" href={href}>{m.common.viewAll}</Link>
      </div>
      <div className="rail-track">
        {movies.slice(0, 12).map((movie, index) => (
          <MovieCard key={movie.id} movie={movie} kind={kind} priority={index < priorityCount} showDate={showDate} />
        ))}
      </div>
    </section>
  );
}
