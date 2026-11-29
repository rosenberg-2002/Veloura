import type { Metadata } from "next";
import Link from "next/link";
import { AwardsHero } from "@/components/AwardsHero";
import { NomineeLine } from "@/components/NomineeLine";
import { StatusPanel } from "@/components/StatusPanel";
import { pageMetadata } from "@/lib/seo";
import { AWARD_IDS, CEREMONIES, shortCategoryNames } from "@/lib/awards";
import { getI18n } from "@/lib/i18n";
import { getFilmArt, imageUrl } from "@/lib/tmdb";
import { getAwardSummaries } from "@/lib/wikidata";

export const dynamic = "force-dynamic";

const BEST_PICTURE = "Q102427";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/awards", { title: m.awards.title, description: m.awards.intro });
}

export default async function AwardsPage() {
  const { m, f } = await getI18n();
  const summaries = await getAwardSummaries().catch(() => null);

  if (!summaries) {
    return <main className="page-shell"><StatusPanel title={m.awards.error.title} message={m.awards.error.message} /></main>;
  }

  // Each ceremony is illustrated by the latest winner of its first (headline) category.
  const headline = (awardId: string) => {
    const summary = summaries.get(awardId);
    const film = summary?.latest.find((nominee) => nominee.film?.tmdb)?.film;
    return summary && film ? { summary, film } : null;
  };
  const lead = headline(BEST_PICTURE);
  const art = await getFilmArt(CEREMONIES.map((ceremony) => headline(ceremony.categories[0])?.film.tmdb));
  const leadFilm = lead?.film.tmdb ? art.get(lead.film.tmdb) : undefined;

  return (
    <main className="listing-page awards-page">
      <AwardsHero
        running={m.awards.running}
        meta={m.awards.categories(AWARD_IDS.length)}
        title={m.awards.title}
        intro={m.awards.intro}
        backdrop={leadFilm?.backdrop_path}
        caption={lead && leadFilm ? { label: `${lead.summary.name} · ${lead.summary.latestYear}`, film: leadFilm.title, href: `/movie/${leadFilm.id}` } : undefined}
      >
        <nav className="ceremony-nav" aria-label={m.awards.title}>
          {CEREMONIES.map((ceremony) => <a href={`#${ceremony.key}`} key={ceremony.key}>{m.awards.ceremonies[ceremony.key]}</a>)}
        </nav>
      </AwardsHero>

      <div className="content-shell">
        {CEREMONIES.map((ceremony) => {
          const names = shortCategoryNames(ceremony.categories.map((award) => summaries.get(award)?.name ?? award));
          const feature = headline(ceremony.categories[0]);
          const film = feature?.film.tmdb ? art.get(feature.film.tmdb) : undefined;
          const poster = imageUrl(film?.poster_path, "w342");
          return (
            <section className="ceremony" id={ceremony.key} key={ceremony.key}>
              <div className="rail-head">
                <h2>{m.awards.ceremonies[ceremony.key]}</h2>
                <span>{f.region(ceremony.country)} · {m.awards.categories(ceremony.categories.length)}</span>
              </div>
              <div className="ceremony-body">
                {feature && film && (
                  <Link className="ceremony-feature" href={`/movie/${film.id}`}>
                    <div className="film-card-poster">
                      {poster ? <img src={poster} alt="" width={342} height={513} loading="lazy" /> : <span>{film.title}</span>}
                    </div>
                    <span>{names[0]} · {feature.summary.latestYear}</span>
                    <strong>{film.title}</strong>
                  </Link>
                )}
                <ol className="ceremony-list">
                  {ceremony.categories.map((award, index) => {
                    const summary = summaries.get(award);
                    return (
                      <li key={award}>
                        <Link href={`/awards/${award}`}>{names[index]}</Link>
                        <span>{summary?.latestYear || "—"}</span>
                        <div>
                          {summary?.latest.length
                            ? summary.latest.map((nominee) => <NomineeLine nominee={nominee} key={nominee.key} />)
                            : <p className="ceremony-empty">{m.awards.noRecent}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          );
        })}
        <p className="attribution">{m.awards.source}</p>
      </div>
    </main>
  );
}
