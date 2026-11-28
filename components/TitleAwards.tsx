import Link from "next/link";
import type { ReactNode } from "react";
import { AWARD_IDS } from "@/lib/awards";
import { getI18n } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { getTitleAwards, type Credit, type TitleAward } from "@/lib/wikidata";

const VISIBLE_ROWS = 10;

export function CreditLinks({ people }: { people: Credit[] }) {
  return (
    <>
      {people.map((person, index) => (
        <span key={person.name}>
          {index > 0 && ", "}
          {person.tmdb ? <Link href={`/person/${person.tmdb}`}>{person.name}</Link> : person.name}
        </span>
      ))}
    </>
  );
}

function AwardRow({ award, m }: { award: TitleAward; m: Messages }) {
  return (
    <li className="award-row" data-won={award.won || undefined}>
      <span>{award.year || "—"}</span>
      <div>
        <strong>{AWARD_IDS.includes(award.award) ? <Link href={`/awards/${award.award}`}>{award.name}</Link> : award.name}</strong>
        {award.people.length > 0 && <p><CreditLinks people={award.people} /></p>}
      </div>
      <b>{award.won ? m.awards.won : m.awards.nominated}</b>
    </li>
  );
}

function Shell({ children, meta, m }: { children: ReactNode; meta?: string; m: Messages }) {
  return (
    <section className="reference-section" id="awards">
      <div className="reference-heading">
        <div><h2>{m.awards.section}</h2></div>
        {meta && <span>{meta}</span>}
      </div>
      {children}
    </section>
  );
}

/** Streams in after the rest of the page: Wikidata takes a few seconds and must not hold up TMDB data. */
export async function TitleAwards({ qid }: { qid: string }) {
  const { m } = await getI18n();
  let awards: TitleAward[];
  try {
    awards = await getTitleAwards(qid);
  } catch {
    return <Shell m={m}><p className="listing-empty">{m.awards.unavailable}</p></Shell>;
  }
  if (!awards.length) return <Shell m={m}><p className="listing-empty">{m.awards.none}</p></Shell>;

  const wins = awards.filter((award) => award.won).length;
  return (
    <Shell m={m} meta={m.awards.summary(wins, awards.length - wins)}>
      <ol className="award-table">{awards.slice(0, VISIBLE_ROWS).map((award) => <AwardRow award={award} m={m} key={`${award.award}-${award.year}`} />)}</ol>
      {awards.length > VISIBLE_ROWS && (
        <details className="data-disclosure">
          <summary>{m.awards.showAll(awards.length)} <span>+</span></summary>
          <ol className="award-table">{awards.slice(VISIBLE_ROWS).map((award) => <AwardRow award={award} m={m} key={`${award.award}-${award.year}`} />)}</ol>
        </details>
      )}
      <p className="attribution">{m.awards.source}</p>
    </Shell>
  );
}

export async function TitleAwardsLoading() {
  const { m } = await getI18n();
  return <Shell m={m}><p className="listing-empty" aria-busy="true">{m.awards.loading}</p></Shell>;
}
