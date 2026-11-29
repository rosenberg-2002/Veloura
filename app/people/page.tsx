import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/PageHead";
import { PeopleSearchField } from "@/components/PeopleSearchField";
import { pageMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n";
import { firstSearchParam, type SearchParam } from "@/lib/search-params";
import { imageUrl, movieYear, tmdbFetch } from "@/lib/tmdb";
import type { MovieSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return pageMetadata("/people", { title: m.people.title, description: m.people.intro });
}


type KnownForMovie = MovieSummary & { media_type: "movie" };

type PopularPerson = {
  id: number;
  name: string;
  gender: number;
  known_for_department: string;
  popularity: number;
  profile_path: string | null;
  known_for: Array<KnownForMovie | { media_type: string }>;
};

type PopularPeopleResponse = {
  page: number;
  results: PopularPerson[];
  total_pages: number;
  total_results: number;
};

type PeoplePageProps = {
  searchParams: Promise<{ q?: SearchParam; role?: SearchParam; sort?: SearchParam }>;
};

const roleValues = ["all", "actresses", "actors"];
const sortValues = ["popularity", "name", "movies"];

function isKnownMovie(item: KnownForMovie | { media_type: string }): item is KnownForMovie {
  return item.media_type === "movie" && "title" in item;
}

function personMovies(person: PopularPerson) {
  return person.known_for.filter(isKnownMovie);
}

export default async function PeoplePage({ searchParams }: PeoplePageProps) {
  const { locale, m, f } = await getI18n();
  const query = await searchParams;
  const searchTerm = firstSearchParam(query.q).trim().slice(0, 80);
  const roleValue = firstSearchParam(query.role);
  const sortValue = firstSearchParam(query.sort);
  const role = roleValues.includes(roleValue) ? roleValue : "all";
  const sort = sortValues.includes(sortValue) ? sortValue : "popularity";

  let responses: PopularPeopleResponse[] = [];
  let hasLoadError = false;

  try {
    if (searchTerm.length >= 2) {
      responses = [await tmdbFetch<PopularPeopleResponse>("/search/person", { query: searchTerm, page: 1, include_adult: false })];
    } else {
      const popularResults = await Promise.allSettled(
        [1, 2, 3].map((page) => tmdbFetch<PopularPeopleResponse>("/person/popular", { page })),
      );
      responses = popularResults
        .filter((result): result is PromiseFulfilledResult<PopularPeopleResponse> => result.status === "fulfilled")
        .map((result) => result.value);

      if (!responses.length) throw new Error("TMDB popular people requests failed");
    }
  } catch {
    hasLoadError = true;
  }

  let people = Array.from(
    new Map(responses.flatMap((response) => response.results).map((person) => [person.id, person])).values(),
  ).filter((person) => person.known_for_department === "Acting" && personMovies(person).length > 0);

  if (searchTerm.length === 1) {
    people = people.filter((person) => person.name.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase()));
  }

  if (role === "actresses") people = people.filter((person) => person.gender === 1);
  if (role === "actors") people = people.filter((person) => person.gender === 2);

  people.sort((left, right) => {
    if (sort === "name") return left.name.localeCompare(right.name, locale);
    if (sort === "movies") return personMovies(right).length - personMovies(left).length || right.popularity - left.popularity;
    return right.popularity - left.popularity;
  });

  people = people.slice(0, 30);
  const roleLabel = m.people.roles[role];

  return (
    <main className="listing-page">
      <PageHead running={m.people.running} meta={m.people.count(people.length)} title={m.people.title} intro={m.people.intro}>
        <form action="/people" className="filters">
          <PeopleSearchField defaultValue={searchTerm} labels={{ label: m.people.searchLabel, placeholder: m.people.placeholder, hint: m.people.hint }} />
          <label>
            <span>{m.people.show}</span>
            <select defaultValue={role} name="role">
              {roleValues.map((value) => <option key={value} value={value}>{m.people.roles[value]}</option>)}
            </select>
          </label>
          <label>
            <span>{m.people.sortBy}</span>
            <select defaultValue={sort} name="sort">
              {sortValues.map((value) => <option key={value} value={value}>{m.people.sorts[value]}</option>)}
            </select>
          </label>
          <button className="button button-primary" type="submit">{m.people.apply}</button>
        </form>
      </PageHead>

      <div className="content-shell">
        <p className="listing-note">
          <span>{searchTerm ? m.people.matching(roleLabel, searchTerm) : roleLabel}</span>
          <span>{m.people.sorts[sort]}</span>
        </p>

        {people.length ? (
          <ol className="person-list" aria-label={m.people.results}>
            {people.map((person) => {
              const portrait = imageUrl(person.profile_path, "w185");
              const movies = personMovies(person).slice(0, 3);
              return (
                <li className="person-row" key={person.id}>
                  <Link className="person-row-photo" href={`/person/${person.id}`} tabIndex={-1} aria-hidden="true">
                    {portrait ? <img alt="" loading="lazy" src={portrait} width={185} height={278} /> : <span>{person.name.charAt(0)}</span>}
                  </Link>
                  <div>
                    <h2><Link href={`/person/${person.id}`}>{person.name}</Link></h2>
                    <p className="person-row-meta">{m.departments[person.known_for_department] ?? person.known_for_department} · {m.people.popularity(f.decimal(person.popularity))}</p>
                    <p className="person-row-known">
                      <span>{m.people.knownFor}</span>
                      {movies.map((movie, index) => (
                        <span key={movie.id}>{index > 0 && " · "}<Link href={`/movie/${movie.id}`}>{movie.title}</Link> <small>{movieYear(movie.release_date)}</small></span>
                      ))}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="listing-empty">
            {hasLoadError ? m.people.loadError : searchTerm ? m.people.noMatch(searchTerm) : m.people.none}
          </p>
        )}
      </div>
    </main>
  );
}
