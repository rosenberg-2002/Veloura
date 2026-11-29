import type { Metadata } from "next";
import Link from "next/link";
import { MovieRail } from "@/components/MovieRail";
import { PageHead } from "@/components/PageHead";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n";
import { getMoviePage } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/genres", { title: m.genres.title, description: m.genres.intro });
}


const featuredGenreIds = [18, 28, 35, 878, 27, 16];

export default async function GenresPage() {
  const { locale, m } = await getI18n();
  const genres = Object.entries(m.genreNames)
    .map(([id, name]) => ({ id: Number(id), name }))
    .sort((left, right) => left.name.localeCompare(right.name, locale));

  const moviePages = await Promise.all(featuredGenreIds.map((id) =>
    getMoviePage("/discover/movie", {
      with_genres: id,
      sort_by: "popularity.desc",
      include_adult: false,
      "vote_count.gte": 100,
    }),
  )).catch(() => null);

  if (!moviePages) {
    return <main className="page-shell"><StatusPanel title={m.genres.error.title} message={m.genres.error.message} /></main>;
  }

  return (
    <main className="listing-page">
      <PageHead running={m.genres.running} meta={genres.length} title={m.genres.title} intro={m.genres.intro} />

      <div className="content-shell">
        <section className="directory" aria-labelledby="genre-directory-title">
          <div className="rail-head">
            <div>
              <h2 id="genre-directory-title">{m.genres.directory}</h2>
              <p>{m.genres.directoryIntro}</p>
            </div>
          </div>
          <ul className="directory-list">
            {genres.map((genre) => (
              <li key={genre.id}><Link href={`/discover?genre=${genre.id}`}>{genre.name}</Link></li>
            ))}
          </ul>
        </section>

        {featuredGenreIds.map((id, index) => (
          <MovieRail
            href={`/discover?genre=${id}`}
            key={id}
            movies={moviePages[index]?.results.slice(0, 8) ?? []}
            title={m.genres.popularIn(m.genreNames[id])}
          />
        ))}
      </div>
    </main>
  );
}
