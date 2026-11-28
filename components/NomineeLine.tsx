import Link from "next/link";
import { CreditLinks } from "@/components/TitleAwards";
import type { Nominee } from "@/lib/wikidata";

/** "Film — person, person": the film links to Veloura when Wikidata knows its TMDB id. */
export function NomineeLine({ nominee }: { nominee: Nominee }) {
  const { film, people } = nominee;
  return (
    <p className="nominee">
      {film && (film.tmdb ? <Link href={`/movie/${film.tmdb}`}>{film.name}</Link> : <span>{film.name}</span>)}
      {people.length > 0 && <small>{film && " · "}<CreditLinks people={people} /></small>}
    </p>
  );
}
