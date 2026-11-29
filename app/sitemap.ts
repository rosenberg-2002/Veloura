import type { MetadataRoute } from "next";
import { AWARD_IDS } from "@/lib/awards";
import { LOCALES } from "@/lib/locale";
import { siteUrl } from "@/lib/seo";
import { tmdbFetch } from "@/lib/tmdb";

type Listing = { results: { id: number }[] };

const STATIC_PATHS = ["/", "/discover", "/genres", "/productions", "/people", "/tv", "/awards"];

/** TMDB list pages to walk (20 titles each): 58 requests, kept well under TMDB's rate limit. */
const LISTS: [prefix: string, endpoint: string, pages: number][] = [
  ["/movie", "/movie/popular", 15],
  ["/movie", "/movie/top_rated", 15],
  ["/movie", "/movie/now_playing", 2],
  ["/movie", "/movie/upcoming", 2],
  ["/tv", "/tv/popular", 8],
  ["/tv", "/tv/top_rated", 8],
  ["/person", "/person/popular", 8],
];

/**
 * Every page in all three languages, each listing its siblings as hreflang alternates.
 * shortcut: only the most popular ~1,100 titles and people, not TMDB's whole catalogue; split into
 * several sitemaps with generateSitemaps if it should grow past Google's 50,000-URL limit.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const requests = LISTS.flatMap(([prefix, endpoint, pages]) =>
    Array.from({ length: pages }, (_, index) =>
      tmdbFetch<Listing>(endpoint, { page: index + 1 })
        .then((list) => list.results.map((item) => `${prefix}/${item.id}`))
        .catch(() => [] as string[])));
  const titles = (await Promise.all(requests)).flat();
  const paths = Array.from(new Set([...STATIC_PATHS, ...AWARD_IDS.map((id) => `/awards/${id}`), ...titles]));

  return paths.flatMap((path) => {
    const languages = Object.fromEntries(LOCALES.map((locale) => [locale, siteUrl(path, locale)]));
    return LOCALES.map((locale) => ({ url: siteUrl(path, locale), alternates: { languages } }));
  });
}
