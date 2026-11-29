import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { ClampText } from "@/components/ClampText";
import { ExternalArrow } from "@/components/ExternalArrow";
import { ImageViewer } from "@/components/ImageViewer";
import { ProgrammeIndex } from "@/components/movie/ProgrammeIndex";
import { StatusPanel } from "@/components/StatusPanel";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { excerpt } from "@/lib/text";
import { getI18n } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { ENTRY_POSTER_SIZES, imageUrl, movieYear, posterSrcSet, rating, tmdbFetch } from "@/lib/tmdb";
import type { PersonDetails, PersonMovieCastCredit, PersonMovieCrewCredit } from "@/lib/types";

export const dynamic = "force-dynamic";
type PersonPageProps = { params: Promise<{ id: string }> };

/** Rows shown before the rest of a filmography folds into a disclosure. */
const VISIBLE_ROWS = 25;

const getPerson = cache((id: string) =>
  tmdbFetch<PersonDetails>(`/person/${id}`, { append_to_response: "movie_credits,external_ids,images" }));

function ageAt(birthday: string | null, deathday: string | null): number | null {
  if (!birthday) return null;
  const start = new Date(`${birthday}T00:00:00Z`);
  const end = deathday ? new Date(`${deathday}T00:00:00Z`) : new Date();
  let age = end.getUTCFullYear() - start.getUTCFullYear();
  if (end.getUTCMonth() < start.getUTCMonth() || (end.getUTCMonth() === start.getUTCMonth() && end.getUTCDate() < start.getUTCDate())) age -= 1;
  return age;
}

function creditTimestamp(credit: PersonMovieCastCredit | PersonMovieCrewCredit): number {
  return credit.release_date ? Date.parse(`${credit.release_date}T00:00:00Z`) : 0;
}

function sortCredits<T extends PersonMovieCastCredit | PersonMovieCrewCredit>(credits: T[]): T[] {
  return [...credits].sort((left, right) => creditTimestamp(right) - creditTimestamp(left) || (right.popularity ?? 0) - (left.popularity ?? 0));
}

function uniqueCast(credits: PersonMovieCastCredit[]): PersonMovieCastCredit[] {
  const movies = new Map<number, PersonMovieCastCredit>();
  for (const credit of sortCredits(credits)) {
    const current = movies.get(credit.id);
    if (!current) movies.set(credit.id, { ...credit });
    else if (credit.character && !current.character.includes(credit.character)) current.character = [current.character, credit.character].filter(Boolean).join(" / ");
  }
  return [...movies.values()];
}

type Credit = PersonMovieCastCredit | PersonMovieCrewCredit;

/** A filmography as a timetable: year, title, role, score. */
function FilmTable({ credits, kind, m }: { credits: Credit[]; kind: "cast" | "crew"; m: Messages }) {
  const roleOf = (credit: Credit) => kind === "cast"
    ? (credit as PersonMovieCastCredit).character
    : `${(credit as PersonMovieCrewCredit).job} · ${m.departments[(credit as PersonMovieCrewCredit).department] ?? (credit as PersonMovieCrewCredit).department}`;
  const rows = (list: Credit[]) => list.map((credit) => (
    <tr key={`${credit.credit_id}-${kind}`}>
      <td>{movieYear(credit.release_date)}</td>
      <td><Link href={`/movie/${credit.id}`}>{credit.title}</Link></td>
      <td>{roleOf(credit)}</td>
      <td>{rating(credit.vote_average)}</td>
    </tr>
  ));

  return (
    <>
      <table className="film-table">
        <thead><tr><th scope="col">{m.common.year}</th><th scope="col">{m.common.title}</th><th scope="col">{m.common.role}</th><th scope="col">{m.common.score}</th></tr></thead>
        <tbody>{rows(credits.slice(0, VISIBLE_ROWS))}</tbody>
      </table>
      {credits.length > VISIBLE_ROWS && (
        <details className="data-disclosure">
          <summary>{m.person.showAll(credits.length)} <span>+</span></summary>
          <table className="film-table">
            <tbody>{rows(credits.slice(VISIBLE_ROWS))}</tbody>
          </table>
        </details>
      )}
    </>
  );
}

function externalLinks(person: PersonDetails, m: Messages) {
  const ids = person.external_ids;
  return [
    person.homepage && { label: m.person.website, href: person.homepage },
    (ids?.imdb_id || person.imdb_id) && { label: "IMDb", href: `https://www.imdb.com/name/${ids?.imdb_id || person.imdb_id}/` },
    ids?.instagram_id && { label: "Instagram", href: `https://www.instagram.com/${ids.instagram_id}/` },
    ids?.twitter_id && { label: "X", href: `https://x.com/${ids.twitter_id}` },
    ids?.facebook_id && { label: "Facebook", href: `https://www.facebook.com/${ids.facebook_id}` },
    ids?.tiktok_id && { label: "TikTok", href: `https://www.tiktok.com/@${ids.tiktok_id}` },
    ids?.youtube_id && { label: "YouTube", href: `https://www.youtube.com/${ids.youtube_id}` },
    ids?.wikidata_id && { label: "Wikidata", href: `https://www.wikidata.org/wiki/${ids.wikidata_id}` },
  ].filter((link): link is { label: string; href: string } => Boolean(link));
}

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return {};
  try {
    const person = await getPerson(id);
    return pageMetadata(`/person/${person.id}`, {
      title: person.name,
      description: person.biography ? excerpt(person.biography, 160) : undefined,
      openGraph: {
        type: "profile",
        images: person.profile_path ? [{ url: imageUrl(person.profile_path, "w500") ?? "", width: 500, height: 750, alt: person.name }] : undefined,
      },
    });
  } catch {
    return {};
  }
}

export default async function PersonPage({ params }: PersonPageProps) {
  const { id } = await params;
  const { locale, m, f } = await getI18n();
  if (!/^\d+$/.test(id)) return <main className="page-shell"><StatusPanel title={m.person.invalid.title} message={m.person.invalid.message} /></main>;
  let person: PersonDetails;
  try {
    person = await getPerson(id);
  } catch {
    return <main className="page-shell"><StatusPanel title={m.person.error.title} message={m.person.error.message} /></main>;
  }

  const cast = uniqueCast(person.movie_credits?.cast ?? []);
  const crew = sortCredits(person.movie_credits?.crew ?? []);
  const uniqueMovieIds = new Set([...cast.map((credit) => credit.id), ...crew.map((credit) => credit.id)]);
  const age = ageAt(person.birthday, person.deathday);
  const portrait = imageUrl(person.profile_path, "w500");
  const profiles = person.images?.profiles ?? [];
  const department = person.known_for_department ? (m.departments[person.known_for_department] ?? person.known_for_department) : m.person.professional;
  const links = externalLinks(person, m);
  const titleSize = person.name.length > 40 ? "entry-title is-xlong" : person.name.length > 18 ? "entry-title is-long" : "entry-title";
  const profileLink = (image: (typeof profiles)[number]) => (
    <a href={imageUrl(image.file_path, "original") ?? "#"} key={image.file_path} rel="noreferrer" target="_blank" data-viewer="profiles" data-size={`${image.width} × ${image.height}`}>
      <img alt="" loading="lazy" src={imageUrl(image.file_path, "w342") ?? ""} />
    </a>
  );
  const paragraphs = (person.biography || "").split(/\n+/).map((paragraph) => paragraph.trim()).filter(Boolean);

  return (
    <main className="movie-detail">
      <JsonLd data={{
        "@type": "Person",
        name: person.name,
        url: siteUrl(`/person/${person.id}`, locale),
        image: portrait ?? undefined,
        description: person.biography ? excerpt(person.biography, 300) : undefined,
        birthDate: person.birthday || undefined,
        deathDate: person.deathday || undefined,
        birthPlace: person.place_of_birth ? { "@type": "Place", name: person.place_of_birth } : undefined,
        sameAs: [person.external_ids?.imdb_id && `https://www.imdb.com/name/${person.external_ids.imdb_id}/`, person.external_ids?.wikidata_id && `https://www.wikidata.org/wiki/${person.external_ids.wikidata_id}`, `https://www.themoviedb.org/person/${person.id}`].filter(Boolean),
      }} />
      <header className="entry content-shell">
        <div className="entry-running">
          <span>No. {person.id} · {department}</span>
          <span>{m.person.credits(uniqueMovieIds.size)}</span>
        </div>
        <div className="entry-grid">
          <div className="entry-main">
            <h1 className={titleSize}>{person.name}</h1>
            <p className="entry-data">
              {person.birthday && (
                <span>
                  <span className="entry-data-label">{m.person.born}</span> {f.date(person.birthday)}
                  {age !== null && !person.deathday && <> · {m.person.age(age)}</>}
                </span>
              )}
              {person.deathday && (
                <span>
                  <span className="entry-data-label">{m.person.died}</span> {f.date(person.deathday)}
                  {age !== null && <> · {m.person.ageAtDeath(age)}</>}
                </span>
              )}
              {person.place_of_birth && <span>{person.place_of_birth}</span>}
            </p>
            <ClampText className="entry-synopsis" text={paragraphs[0] ?? m.person.noBiography} labels={{ more: m.common.more, less: m.common.less }} />
            {paragraphs.length > 1 && (
              <details className="data-disclosure biography">
                <summary>{m.person.readMore} <span>+</span></summary>
                {paragraphs.slice(1).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </details>
            )}
            {links.length > 0 && (
              <p className="entry-links">
                {links.map((link) => <a href={link.href} key={link.label} rel="noreferrer" target="_blank">{link.label} <ExternalArrow /></a>)}
              </p>
            )}
          </div>
          <aside className="entry-side">
            {portrait
              ? <a className="entry-poster-link" href={imageUrl(person.profile_path, "original") ?? portrait} data-viewer="profiles" target="_blank" rel="noreferrer"><img className="entry-poster" alt={person.name} src={portrait} srcSet={posterSrcSet(person.profile_path)} sizes={ENTRY_POSTER_SIZES} width={500} height={750} fetchPriority="high" /></a>
              : <div className="entry-poster entry-poster-empty"><span>{person.name}</span></div>}
            <dl className="entry-score">
              <div><dt>{m.movie.popularity}</dt><dd>{f.decimal(person.popularity)}</dd></div>
              <div><dt>{m.person.filmsLabel}</dt><dd>{uniqueMovieIds.size}</dd></div>
            </dl>
          </aside>
        </div>
      </header>

      <div className="content-shell encyclopedia">
        <ProgrammeIndex label={m.person.indexLabel} items={[
          { id: "biography", label: m.person.index.biography },
          ...(cast.length > 0 ? [{ id: "cast", label: m.person.index.cast }] : []),
          ...(crew.length > 0 ? [{ id: "crew", label: m.person.index.crew }] : []),
          ...(profiles.length > 0 ? [{ id: "images", label: m.person.index.images }] : []),
        ]} />

        <section className="reference-section" id="biography">
          <div className="reference-heading">
            <div><h2>{m.person.facts}</h2></div>
          </div>
          <dl className="fact-grid">
            <div><dt>{m.person.knownFor}</dt><dd>{department}</dd></div>
            <div><dt>{m.person.born}</dt><dd>{person.birthday ? f.date(person.birthday) : m.common.notListed}</dd></div>
            {person.deathday && <div><dt>{m.person.died}</dt><dd>{f.date(person.deathday)}</dd></div>}
            <div><dt>{m.person.birthplace}</dt><dd>{person.place_of_birth || m.common.notListed}</dd></div>
            <div><dt>{m.person.gender}</dt><dd>{m.person.genders[person.gender] ?? m.person.genders[0]}</dd></div>
            <div><dt>{m.movie.tmdbId}</dt><dd>{person.id}</dd></div>
            {person.also_known_as.length > 0 && <div className="fact-wide"><dt>{m.person.alsoKnownAs}</dt><dd>{person.also_known_as.join(" · ")}</dd></div>}
          </dl>
        </section>

        {cast.length > 0 && (
          <section className="reference-section" id="cast">
            <div className="reference-heading">
              <div><h2>{m.person.asCast}</h2></div>
              <span>{m.person.titles(cast.length)}</span>
            </div>
            <FilmTable credits={cast} kind="cast" m={m} />
          </section>
        )}

        {crew.length > 0 && (
          <section className="reference-section" id="crew">
            <div className="reference-heading">
              <div><h2>{m.person.asCrew}</h2></div>
              <span>{m.person.titles(crew.length)}</span>
            </div>
            <FilmTable credits={crew} kind="crew" m={m} />
          </section>
        )}

        {profiles.length > 0 && (
          <section className="reference-section" id="images">
            <div className="reference-heading">
              <div><h2>{m.person.profileImages}</h2></div>
              <span>{m.person.images(profiles.length)}</span>
            </div>
            <div className="poster-gallery">
              {profiles.slice(0, 12).map(profileLink)}
            </div>
            {profiles.length > 12 && (
              <details className="data-disclosure gallery-disclosure">
                <summary>{m.movie.more(profiles.length - 12)} <span>+</span></summary>
                <div className="poster-gallery expanded-media">{profiles.slice(12).map(profileLink)}</div>
              </details>
            )}
          </section>
        )}
      </div>
      <ImageViewer labels={m.viewer} />
    </main>
  );
}
