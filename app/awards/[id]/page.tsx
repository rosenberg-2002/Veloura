import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AwardsHero } from "@/components/AwardsHero";
import { NomineeLine } from "@/components/NomineeLine";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { ceremonyOf } from "@/lib/awards";
import { getI18n } from "@/lib/i18n";
import { firstSearchParam, type SearchParam } from "@/lib/search-params";
import { getFilmArt, imageUrl } from "@/lib/tmdb";
import { getAwardHistory } from "@/lib/wikidata";

export const dynamic = "force-dynamic";

type AwardPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ decade?: SearchParam }>;
};

// generateMetadata and the page share one Wikidata round trip.
const loadHistory = cache((id: string, decade: string) => getAwardHistory(id, decade));

export async function generateMetadata({ params, searchParams }: AwardPageProps): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { m } = await getI18n();
  const history = await loadHistory(id, firstSearchParam(query.decade)).catch(() => null);
  return pageMetadata(`/awards/${id}`, { title: history?.name ?? m.awards.title });
}

export default async function AwardPage({ params, searchParams }: AwardPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { m } = await getI18n();
  const ceremony = ceremonyOf(id);
  if (!ceremony) notFound();

  const history = await loadHistory(id, firstSearchParam(query.decade)).catch(() => undefined);
  if (history === undefined) {
    return <main className="page-shell"><StatusPanel title={m.awards.error.title} message={m.awards.error.message} /></main>;
  }
  if (!history) notFound();

  // One poster per year: the (first) winning film.
  const winnerFilm = (year: (typeof history.years)[number]) => year.winners.find((nominee) => nominee.film?.tmdb)?.film?.tmdb;
  const art = await getFilmArt(history.years.map(winnerFilm));
  const newest = history.years.find((year) => art.get(winnerFilm(year) ?? "")?.backdrop_path);
  const newestFilm = newest ? art.get(winnerFilm(newest) ?? "") : undefined;

  return (
    <main className="listing-page awards-page">
      <AwardsHero
        running={m.awards.ceremonies[ceremony.key]}
        meta={history.decade ? m.awards.decade(history.decade) : undefined}
        title={history.name}
        backdrop={newestFilm?.backdrop_path}
        caption={newest && newestFilm ? { label: `${m.awards.winner} · ${newest.year}`, film: newestFilm.title, href: `/movie/${newestFilm.id}` } : undefined}
      >
        {history.decades.length > 1 && (
          <nav className="decade-nav" aria-label={m.awards.decades}>
            {history.decades.map((decade) => (
              <a aria-current={decade === history.decade ? "page" : undefined} href={`/awards/${id}?decade=${decade}`} key={decade}>{decade}</a>
            ))}
          </nav>
        )}
      </AwardsHero>

      <div className="content-shell">
        <p className="awards-back"><Link href={`/awards#${ceremony.key}`}>← {m.awards.ceremonies[ceremony.key]}</Link></p>
        {history.years.length ? (
          <ol className="award-years">
            {history.years.map((entry) => {
              const filmId = winnerFilm(entry);
              const poster = imageUrl(filmId ? art.get(filmId)?.poster_path : null, "w185");
              return (
                <li key={entry.year}>
                  <span className="award-year">{entry.year}</span>
                  <div className="award-poster">
                    {poster && filmId && <Link href={`/movie/${filmId}`} tabIndex={-1} aria-hidden="true"><img src={poster} alt="" width={185} height={278} loading="lazy" /></Link>}
                  </div>
                  <div className="award-entries">
                    {entry.winners.map((nominee) => (
                      <div className="award-winner" key={nominee.key}>
                        <b>{m.awards.winner}</b>
                        <NomineeLine nominee={nominee} />
                      </div>
                    ))}
                    {entry.nominees.length > 0 && (
                      <div className="award-nominees">
                        <b>{m.awards.nominees}</b>
                        <div>{entry.nominees.map((nominee) => <NomineeLine nominee={nominee} key={nominee.key} />)}</div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        ) : <p className="listing-empty">{m.awards.noEntries}</p>}
        <p className="attribution">{m.awards.source}</p>
      </div>
    </main>
  );
}
