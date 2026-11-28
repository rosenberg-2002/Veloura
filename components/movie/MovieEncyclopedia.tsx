import Link from "next/link";
import { Suspense } from "react";
import { ExternalArrow } from "@/components/ExternalArrow";
import { MovieRail } from "@/components/MovieRail";
import { ProgrammeIndex } from "@/components/movie/ProgrammeIndex";
import { TitleAwards, TitleAwardsLoading } from "@/components/TitleAwards";
import { getI18n, type Formats } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { imageUrl, movieYear, rating } from "@/lib/tmdb";
import { excerpt } from "@/lib/text";
import { isQid } from "@/lib/wikidata";
import type {
  CollectionDetails,
  CrewMember,
  MovieDetails,
  ProductionCompany,
  ReleaseDateGroup,
  WatchProvider,
  WatchRegion,
} from "@/lib/types";

type MovieEncyclopediaProps = {
  movie: MovieDetails;
  /** Fetched after the film; streamed in so it never holds up the rest of the page. */
  collection: Promise<CollectionDetails | null> | null;
};

const departmentOrder = [
  "Directing",
  "Writing",
  "Production",
  "Camera",
  "Editing",
  "Sound",
  "Art",
  "Costume & Make-Up",
  "Visual Effects",
  "Lighting",
  "Crew",
];

function uniqueCrew(crew: CrewMember[], jobs: string[]) {
  const matches = crew.filter((person) => jobs.includes(person.job));
  return Array.from(new Map(matches.map((person) => [`${person.id}-${person.job}`, person])).values());
}

// Long reviews are cut on the server (the full text is one link away); whole reviews were ~36 KB of HTML.
const REVIEW_CHARS = 600;

function PeopleLine({ label, people }: { label: string; people: CrewMember[] }) {
  if (!people.length) return null;
  return (
    <div className="creative-row">
      <span>{label}</span>
      <p>{people.map((person, index) => (
        <span key={`${person.id}-${person.job}`}>
          <a href={`/person/${person.id}`}>{person.name}</a>
          {index < people.length - 1 ? ", " : ""}
        </span>
      ))}</p>
    </div>
  );
}

// Text only: two inks (posters and stills are the only full colour), and no logo image requests.
function CompanyCard({ company, f }: { company: ProductionCompany; f: Formats }) {
  return (
    <a className="company-card" href={`/company/${company.id}`}>
      <strong>{company.name}</strong>
      {company.origin_country && <small>{f.region(company.origin_country)}</small>}
    </a>
  );
}

function ProviderGroup({ label, providers }: { label: string; providers?: WatchProvider[] }) {
  if (!providers?.length) return null;
  return (
    <div className="provider-group">
      <span>{label}</span>
      <p>{providers.map((provider) => provider.provider_name).join(" · ")}</p>
    </div>
  );
}

function ProviderRegion({ code, region, m, f }: { code: string; region: WatchRegion; m: Messages; f: Formats }) {
  return (
    <article className="provider-region">
      <div className="provider-region-heading">
        <h3>{f.region(code)}</h3>
        <a href={region.link} target="_blank" rel="noreferrer">{m.movie.seeOptions} <ExternalArrow /></a>
      </div>
      <ProviderGroup label={m.movie.stream} providers={region.flatrate} />
      <ProviderGroup label={m.movie.free} providers={region.free} />
      <ProviderGroup label={m.movie.ads} providers={region.ads} />
      <ProviderGroup label={m.movie.rent} providers={region.rent} />
      <ProviderGroup label={m.movie.buy} providers={region.buy} />
    </article>
  );
}

function ReleaseRegion({ group, m, f }: { group: ReleaseDateGroup; m: Messages; f: Formats }) {
  return (
    <article className="release-region">
      <h3>{f.region(group.iso_3166_1)} <small>{group.iso_3166_1}</small></h3>
      <div>
        {group.release_dates.map((release, index) => (
          <div className="release-entry" key={`${release.release_date}-${release.type}-${index}`}>
            <time dateTime={release.release_date}>{f.date(release.release_date)}</time>
            <span>{m.movie.releaseTypes[release.type] ?? m.movie.release}</span>
            {release.certification && <strong>{release.certification}</strong>}
            {release.note && <p>{release.note}</p>}
            {!!release.descriptors?.length && <p>{release.descriptors.join(", ")}</p>}
          </div>
        ))}
      </div>
    </article>
  );
}

async function CollectionSection({ collection: pending }: { collection: Promise<CollectionDetails | null> }) {
  const collection = await pending;
  if (!collection) return null;
  return (
    <section className="collection-section" style={collection.backdrop_path ? { backgroundImage: `url(${imageUrl(collection.backdrop_path, "w1280")})` } : undefined}>
      <div className="collection-wash" />
      <div>
        <h2>{collection.name}</h2>
        {collection.overview && <p>{collection.overview}</p>}
        <div className="collection-parts">
          {[...collection.parts].sort((a, b) => (a.release_date || "9999").localeCompare(b.release_date || "9999")).map((part) => (
            <Link href={`/movie/${part.id}`} key={part.id}><span>{movieYear(part.release_date)}</span><strong>{part.title}</strong></Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function MovieEncyclopedia({ movie, collection }: MovieEncyclopediaProps) {
  const { m, f } = await getI18n();
  const cast = movie.credits?.cast ?? [];
  const crew = movie.credits?.crew ?? [];
  const directors = uniqueCrew(crew, ["Director"]);
  const writers = uniqueCrew(crew, ["Writer", "Screenplay", "Story", "Novel"]);
  const producers = uniqueCrew(crew, ["Producer", "Executive Producer"]);
  const composers = uniqueCrew(crew, ["Original Music Composer", "Music"]);
  const cinematographers = uniqueCrew(crew, ["Director of Photography"]);
  const editors = uniqueCrew(crew, ["Editor"]);
  const groupedCrew = Array.from(
    crew.reduce((groups, person) => {
      const group = groups.get(person.department) ?? [];
      group.push(person);
      groups.set(person.department, group);
      return groups;
    }, new Map<string, CrewMember[]>()),
  ).sort(([a], [b]) => {
    const ai = departmentOrder.indexOf(a);
    const bi = departmentOrder.indexOf(b);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b);
  });
  const releases = [...(movie.release_dates?.results ?? [])].sort((a, b) => {
    const priority = ["US", "VN", "JP", "GB", "CA", "AU"];
    const ai = priority.indexOf(a.iso_3166_1);
    const bi = priority.indexOf(b.iso_3166_1);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.iso_3166_1.localeCompare(b.iso_3166_1);
  });
  const watchRegions = Object.entries(movie["watch/providers"]?.results ?? {}).sort(([a], [b]) => {
    const priority = ["VN", "US", "JP", "GB", "CA", "AU"];
    const ai = priority.indexOf(a);
    const bi = priority.indexOf(b);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b);
  });
  const videos = (movie.videos?.results ?? []).filter((video) => video.site === "YouTube");
  // Popular films carry 100+ images; every one rendered was HTML twice over (markup + RSC payload).
  // Keep the first few dozen, which the viewer can page through, and link to TMDB for the rest.
  const allImages = movie.images ?? { backdrops: [], posters: [], logos: [] };
  const backdrops = allImages.backdrops.slice(0, 20);
  const posters = allImages.posters.slice(0, 32);
  const logos = allImages.logos.slice(0, 16);
  const artworkTotal = allImages.backdrops.length + allImages.posters.length + allImages.logos.length;
  const reviews = movie.reviews?.results ?? [];
  const alternativeTitles = movie.alternative_titles?.titles ?? [];
  const translations = movie.translations?.translations ?? [];
  const externalIds = movie.external_ids;
  const certification = releases
    .find((group) => group.iso_3166_1 === "US")
    ?.release_dates.find((release) => release.certification)?.certification;
  const imdbId = externalIds?.imdb_id || movie.imdb_id;
  const wikidataRaw = externalIds?.wikidata_id;
  const wikidataId = isQid(wikidataRaw) ? wikidataRaw : null;

  const videoLink = (video: (typeof videos)[number]) => (
    <a href={`https://www.youtube.com/watch?v=${video.key}`} target="_blank" rel="noreferrer" key={video.id}>
      <div><img src={`https://i.ytimg.com/vi/${video.key}/hqdefault.jpg`} alt="" loading="lazy" /><span className="media-play"><i /></span></div>
      <h3>{video.name}</h3><p>{video.type}{video.official ? ` · ${m.movie.official}` : ""}</p>
    </a>
  );

  return (
    <div className="content-shell encyclopedia">
      <ProgrammeIndex label={m.movie.indexLabel} items={[
        { id: "story", label: m.movie.index.credits },
        ...(wikidataId ? [{ id: "awards", label: m.awards.section }] : []),
        ...(cast.length > 0 ? [{ id: "cast", label: m.movie.index.cast }] : []),
        ...(crew.length > 0 ? [{ id: "crew", label: m.movie.index.crew }] : []),
        { id: "details", label: m.movie.index.details },
        ...(releases.length > 0 ? [{ id: "releases", label: m.movie.index.releases }] : []),
        ...(videos.length > 0 ? [{ id: "media", label: m.movie.index.media }] : []),
        ...(backdrops.length > 0 || posters.length > 0 || logos.length > 0 ? [{ id: "artwork", label: m.movie.index.artwork }] : []),
        ...(reviews.length > 0 ? [{ id: "reviews", label: m.movie.index.reviews }] : []),
      ]} />

      <div className="reference-layout" id="story">
        <article className="reference-main">
          <section className="reference-section story-section">
            <h2>{m.movie.keyCredits}</h2>
            {(directors.length > 0 || writers.length > 0 || producers.length > 0 || composers.length > 0 || cinematographers.length > 0 || editors.length > 0) && (
              <div className="creative-table">
                <PeopleLine label={m.movie.directedBy} people={directors} />
                <PeopleLine label={m.movie.writing} people={writers} />
                <PeopleLine label={m.movie.producedBy} people={producers} />
                <PeopleLine label={m.movie.music} people={composers} />
                <PeopleLine label={m.movie.cinematography} people={cinematographers} />
                <PeopleLine label={m.movie.editing} people={editors} />
              </div>
            )}
          </section>
        </article>

        <aside className="reference-sidebar" aria-labelledby="glance-title">
          <h2 id="glance-title">{m.movie.atAGlance}</h2>
          <dl>
            {movie.original_title && movie.original_title !== movie.title && <><dt>{m.movie.originalTitle}</dt><dd lang={movie.original_language}>{movie.original_title}</dd></>}
            <dt>{m.movie.status}</dt><dd>{m.movie.statuses[movie.status] ?? movie.status}</dd>
            {certification && <><dt>{m.movie.certification}</dt><dd>{certification}</dd></>}
            {movie.release_date && <><dt>{m.movie.primaryRelease}</dt><dd>{f.date(movie.release_date)}</dd></>}
            <dt>{m.movie.originalLanguage}</dt><dd>{f.language(movie.original_language)}</dd>
            {movie.origin_country?.length > 0 && <><dt>{m.movie.countryOfOrigin}</dt><dd>{movie.origin_country.map(f.region).join(", ")}</dd></>}
            {movie.production_countries.length > 0 && <><dt>{m.movie.productionCountries}</dt><dd>{movie.production_countries.map((country) => f.region(country.iso_3166_1)).join(", ")}</dd></>}
            <dt>{m.movie.tmdbId}</dt><dd>{movie.id}</dd>
            {imdbId && <><dt>{m.movie.imdbId}</dt><dd>{imdbId}</dd></>}
            {externalIds?.wikidata_id && <><dt>{m.movie.wikidataId}</dt><dd>{externalIds.wikidata_id}</dd></>}
          </dl>
          <div className="external-links">
            {movie.homepage && <a href={movie.homepage} target="_blank" rel="noreferrer">{m.movie.website} <ExternalArrow /></a>}
            {imdbId && <a href={`https://www.imdb.com/title/${imdbId}/`} target="_blank" rel="noreferrer">IMDb <ExternalArrow /></a>}
            {externalIds?.wikidata_id && <a href={`https://www.wikidata.org/wiki/${externalIds.wikidata_id}`} target="_blank" rel="noreferrer">Wikidata <ExternalArrow /></a>}
            {externalIds?.facebook_id && <a href={`https://www.facebook.com/${externalIds.facebook_id}`} target="_blank" rel="noreferrer">Facebook <ExternalArrow /></a>}
            {externalIds?.instagram_id && <a href={`https://www.instagram.com/${externalIds.instagram_id}`} target="_blank" rel="noreferrer">Instagram <ExternalArrow /></a>}
            {externalIds?.twitter_id && <a href={`https://x.com/${externalIds.twitter_id}`} target="_blank" rel="noreferrer">X <ExternalArrow /></a>}
          </div>
        </aside>
      </div>

      {wikidataId && (
        <Suspense fallback={<TitleAwardsLoading />}>
          <TitleAwards qid={wikidataId} />
        </Suspense>
      )}

      <div className="encyclopedia-columns">
      {cast.length > 0 && (
        <section className="reference-section" id="cast">
          <div className="reference-heading">
            <div><h2>{m.movie.cast}</h2></div>
            <span>{m.movie.credits(cast.length)}</span>
          </div>
          <div className="full-cast-grid">
            {cast.slice(0, 12).map((person, index) => {
              const portrait = imageUrl(person.profile_path, "w342");
              return (
                <a className="full-cast-card" href={`/person/${person.id}`} key={`${person.credit_id ?? person.id}-${index}`}>
                  <div>{portrait ? <img src={portrait} alt="" loading="lazy" /> : <span aria-hidden="true">{person.name.slice(0, 1)}</span>}</div>
                  <h3>{person.name}</h3>
                  <p>{person.character || m.movie.unspecifiedRole}</p>
                </a>
              );
            })}
          </div>
          {cast.length > 12 && (
            <details className="data-disclosure">
              <summary>{m.movie.viewAllCast(cast.length)} <span>+</span></summary>
              <div className="credit-list">
                {cast.slice(12).map((person, index) => (
                  <a href={`/person/${person.id}`} key={`${person.credit_id ?? person.id}-all-${index}`}>
                    <strong>{person.name}</strong><span>{person.character || m.movie.unspecifiedRole}</span>
                  </a>
                ))}
              </div>
            </details>
          )}
        </section>
      )}

      {groupedCrew.length > 0 && (
        <section className="reference-section" id="crew">
          <div className="reference-heading">
            <div><h2>{m.movie.fullCrew}</h2></div>
            <span>{m.movie.credits(crew.length)}</span>
          </div>
          <div className="crew-departments">
            {groupedCrew.map(([department, people], index) => (
              <details className="crew-department" key={department} open={index < 2}>
                <summary><span>{m.departments[department] ?? department}</span><small>{m.movie.credits(people.length)}</small><i>+</i></summary>
                <div>
                  {people.map((person, personIndex) => (
                    <a href={`/person/${person.id}`} key={`${person.credit_id ?? person.id}-${person.job}-${personIndex}`}>
                      <strong>{person.name}</strong><span>{person.job}</span>
                    </a>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      <section className="reference-section" id="details">
        <div className="reference-heading">
          <div><h2>{m.movie.details}</h2></div>
        </div>
        {(movie.budget > 0 || movie.revenue > 0 || movie.popularity) && (
          <div className="business-grid">
            {movie.budget > 0 && <div><span>{m.movie.budget}</span><strong>{f.money(movie.budget)}</strong></div>}
            {movie.revenue > 0 && <div><span>{m.movie.revenue}</span><strong>{f.money(movie.revenue)}</strong></div>}
            {movie.budget > 0 && movie.revenue > 0 && <div><span>{m.movie.ratio}</span><strong>{f.decimal(movie.revenue / movie.budget)}×</strong></div>}
            {!!movie.popularity && <div><span>{m.movie.popularity}</span><strong>{f.decimal(movie.popularity)}</strong></div>}
          </div>
        )}
        <div className="detail-columns">
          {movie.production_companies.length > 0 && (
            <div>
              <h3>{m.movie.companies}</h3>
              <div className="company-grid">{movie.production_companies.map((company) => <CompanyCard company={company} f={f} key={company.id} />)}</div>
            </div>
          )}
          <div className="language-panel">
            {movie.spoken_languages.length > 0 && <div><h3>{m.movie.languages}</h3><p>{movie.spoken_languages.map((language) => f.language(language.iso_639_1)).join(", ")}</p></div>}
            {movie.genres.length > 0 && <div><h3>{m.movie.genres}</h3><p className="tag-list">{movie.genres.map((genre) => <Link href={`/discover?genre=${genre.id}`} key={genre.id}>{genre.name}</Link>)}</p></div>}
            {!!movie.keywords?.keywords.length && <div><h3>{m.movie.keywords}</h3><p className="tag-list muted">{movie.keywords.keywords.map((keyword) => <span key={keyword.id}>{keyword.name}</span>)}</p></div>}
          </div>
        </div>
      </section>
      </div>

      {collection && (
        <Suspense fallback={null}>
          <CollectionSection collection={collection} />
        </Suspense>
      )}

      <div className="encyclopedia-columns">
      {releases.length > 0 && (
        <section className="reference-section" id="releases">
          <div className="reference-heading">
            <div><h2>{m.movie.releases}</h2></div>
            <span>{m.movie.regions(releases.length)}</span>
          </div>
          <div className="release-grid">{releases.slice(0, 6).map((group) => <ReleaseRegion group={group} m={m} f={f} key={group.iso_3166_1} />)}</div>
          {releases.length > 6 && (
            <details className="data-disclosure">
              <summary>{m.movie.allReleases} <span>+</span></summary>
              <div className="release-grid expanded">{releases.slice(6).map((group) => <ReleaseRegion group={group} m={m} f={f} key={group.iso_3166_1} />)}</div>
            </details>
          )}
        </section>
      )}

      {watchRegions.length > 0 && (
        <section className="reference-section">
          <div className="reference-heading">
            <div><h2>{m.movie.whereToWatch}</h2></div>
            <span>{m.movie.regions(watchRegions.length)}</span>
          </div>
          <div className="provider-regions">{watchRegions.slice(0, 2).map(([code, region]) => <ProviderRegion code={code} region={region} m={m} f={f} key={code} />)}</div>
          {watchRegions.length > 2 && (
            <details className="data-disclosure">
              <summary>{m.movie.allRegions} <span>+</span></summary>
              <div className="provider-regions expanded">{watchRegions.slice(2).map(([code, region]) => <ProviderRegion code={code} region={region} m={m} f={f} key={code} />)}</div>
            </details>
          )}
          <p className="attribution">{m.movie.justWatch}</p>
        </section>
      )}

      {(alternativeTitles.length > 0 || translations.length > 0) && (
        <section className="reference-section">
          <div className="reference-heading">
            <div><h2>{m.movie.titles}</h2></div>
          </div>
          {alternativeTitles.length > 0 && (
            <details className="data-disclosure">
              <summary>{m.movie.alternativeTitles(alternativeTitles.length)} <span>+</span></summary>
              <div className="title-table">
                {alternativeTitles.map((title, index) => <div key={`${title.iso_3166_1}-${title.title}-${index}`}><span>{f.region(title.iso_3166_1)}</span><strong>{title.title}</strong><small>{title.type}</small></div>)}
              </div>
            </details>
          )}
          {translations.length > 0 && (
            <details className="data-disclosure">
              <summary>{m.movie.translations(translations.length)} <span>+</span></summary>
              <div className="title-table">
                {translations.map((translation, index) => (
                  <div key={`${translation.iso_639_1}-${translation.iso_3166_1}-${index}`}>
                    <span>{f.language(translation.iso_639_1)} · {translation.iso_3166_1}</span>
                    <strong lang={translation.iso_639_1}>{translation.data.title || movie.title}</strong>
                    <small lang={translation.iso_639_1}>{translation.data.tagline}</small>
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>
      )}

      {videos.length > 0 && (
        <section className="reference-section" id="media">
          <div className="reference-heading">
            <div><h2>{m.movie.videos}</h2></div>
            <span>{m.movie.videoCount(videos.length)}</span>
          </div>
          <div className="video-grid">{videos.slice(0, 6).map(videoLink)}</div>
          {videos.length > 6 && (
            <details className="data-disclosure gallery-disclosure">
              <summary>{m.movie.moreVideos(videos.length - 6)} <span>+</span></summary>
              <div className="video-grid expanded-media">{videos.slice(6).map(videoLink)}</div>
            </details>
          )}
        </section>
      )}

      {(backdrops.length > 0 || posters.length > 0 || logos.length > 0) && (
        <section className="reference-section" id="artwork">
          <div className="reference-heading">
            <div><h2>{m.movie.artwork}</h2></div>
            <span>{m.movie.artworkCount(artworkTotal)}</span>
          </div>
          {backdrops.length > 0 && (
            <div className="gallery-block">
              <h3>{m.movie.backdrops} <span>{backdrops.length}</span></h3>
              <div className="backdrop-gallery">{backdrops.slice(0, 8).map((image) => <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer="backdrops" data-size={`${image.width} × ${image.height}`}><img src={imageUrl(image.file_path, "w780") ?? ""} alt="" loading="lazy" /></a>)}</div>
              {backdrops.length > 8 && <details className="data-disclosure gallery-disclosure"><summary>{m.movie.more(backdrops.length - 8)} <span>+</span></summary><div className="backdrop-gallery expanded-media">{backdrops.slice(8).map((image) => <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer="backdrops" data-size={`${image.width} × ${image.height}`}><img src={imageUrl(image.file_path, "w780") ?? ""} alt="" loading="lazy" /></a>)}</div></details>}
            </div>
          )}
          {posters.length > 0 && (
            <div className="gallery-block">
              <h3>{m.movie.posters} <span>{posters.length}</span></h3>
              <div className="poster-gallery">{posters.slice(0, 16).map((image) => <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer="posters" data-size={`${image.width} × ${image.height}`}><img src={imageUrl(image.file_path, "w342") ?? ""} alt="" loading="lazy" /></a>)}</div>
              {posters.length > 16 && <details className="data-disclosure gallery-disclosure"><summary>{m.movie.more(posters.length - 16)} <span>+</span></summary><div className="poster-gallery expanded-media">{posters.slice(16).map((image) => <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer="posters" data-size={`${image.width} × ${image.height}`}><img src={imageUrl(image.file_path, "w342") ?? ""} alt="" loading="lazy" /></a>)}</div></details>}
            </div>
          )}
          {logos.length > 0 && (
            <div className="gallery-block">
              <h3>{m.movie.logos} <span>{logos.length}</span></h3>
              <div className="logo-gallery">{logos.slice(0, 12).map((image) => <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer="logos" data-size={`${image.width} × ${image.height}`}><img src={imageUrl(image.file_path, "w500") ?? ""} alt={movie.title} loading="lazy" /></a>)}</div>
              {logos.length > 12 && <details className="data-disclosure gallery-disclosure"><summary>{m.movie.more(logos.length - 12)} <span>+</span></summary><div className="logo-gallery expanded-media">{logos.slice(12).map((image) => <a href={imageUrl(image.file_path, "original") ?? "#"} target="_blank" rel="noreferrer" key={image.file_path} data-viewer="logos" data-size={`${image.width} × ${image.height}`}><img src={imageUrl(image.file_path, "w500") ?? ""} alt={movie.title} loading="lazy" /></a>)}</div></details>}
            </div>
          )}
          {artworkTotal > backdrops.length + posters.length + logos.length && (
            <a className="text-link" href={`https://www.themoviedb.org/movie/${movie.id}/images/posters`} target="_blank" rel="noreferrer">{m.movie.viewOnTmdb} <ExternalArrow /></a>
          )}
        </section>
      )}

      {reviews.length > 0 && (
        <section className="reference-section" id="reviews">
          <div className="reference-heading">
            <div><h2>{m.movie.reviews}</h2></div>
            <span>{m.movie.reviewCount(movie.reviews?.total_results ?? reviews.length)}</span>
          </div>
          <div className="review-list">
            {reviews.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-meta"><div><strong>{review.author_details.name || review.author}</strong><span>@{review.author_details.username}</span></div>{review.author_details.rating != null && <b>{rating(review.author_details.rating)}</b>}</div>
                <p>{excerpt(review.content, REVIEW_CHARS)}</p>
                <div><time dateTime={review.created_at}>{f.date(review.created_at)}</time><a href={review.url} target="_blank" rel="noreferrer">{m.movie.originalReview} <ExternalArrow /></a></div>
              </article>
            ))}
          </div>
        </section>
      )}
      </div>

      <MovieRail title={m.movie.similar} movies={movie.similar?.results ?? []} />
      <MovieRail title={m.movie.recommended} movies={movie.recommendations?.results ?? []} />
    </div>
  );
}
