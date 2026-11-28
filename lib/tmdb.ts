import { getLocale, LOCALE_TAGS } from "./i18n";
import { memoCache } from "./memo";
import type { Messages } from "./messages";
import type { MoviePageResponse, MovieSummary } from "./types";

const DIRECT_API_BASE = "https://api.themoviedb.org/3";

function apiBase() {
  return process.env.TMDB_API_BASE?.trim().replace(/\/$/, "") || DIRECT_API_BASE;
}
const IMAGE_BASE = "https://image.tmdb.org/t/p";
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_ATTEMPTS = 2;

export type TmdbParameter = string | number | boolean | null | undefined;
export type TmdbParameters = Readonly<Record<string, TmdbParameter>>;

export type TmdbErrorCode = "configuration" | "network" | "response";

export class TmdbError extends Error {
  readonly code: TmdbErrorCode;
  readonly status?: number;

  constructor(message: string, code: TmdbErrorCode, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = "TmdbError";
    this.code = code;
    this.status = options?.status;
  }
}

type TmdbCredentials = {
  apiKey?: string;
  readAccessToken?: string;
};

function credentials(): TmdbCredentials {
  const readAccessToken = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  const apiKey = process.env.TMDB_API_KEY?.trim();

  if (!readAccessToken && !apiKey) {
    throw new TmdbError(
      "Configure TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY before requesting TMDB.",
      "configuration",
    );
  }

  return { apiKey, readAccessToken };
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function request<T>(url: URL, readAccessToken?: string, composeText = false): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const headers = new Headers({ Accept: "application/json" });
      if (readAccessToken) headers.set("Authorization", `Bearer ${readAccessToken}`);

      const response = await fetch(url, {
        headers,
        next: { revalidate: 1_800 },
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = new TmdbError(
          `TMDB returned HTTP ${response.status}.`,
          "response",
          { status: response.status },
        );
        if (!isRetryableStatus(response.status) || attempt === MAX_ATTEMPTS) throw error;
        lastError = error;
      } else {
        // Some TMDB Vietnamese text arrives decomposed (NFD); serif fonts then draw the accents apart.
        return (composeText ? JSON.parse((await response.text()).normalize("NFC")) : await response.json()) as T;
      }
    } catch (error) {
      if (error instanceof TmdbError && !isRetryableStatus(error.status ?? 0)) throw error;
      lastError = error;
      if (attempt === MAX_ATTEMPTS) break;
    } finally {
      clearTimeout(timeout);
    }

    await wait(250 * attempt);
  }

  if (lastError instanceof TmdbError) throw lastError;
  throw new TmdbError("TMDB could not be reached after retrying.", "network", { cause: lastError });
}

export async function tmdbFetch<T>(path: string, parameters: TmdbParameters = {}): Promise<T> {
  if (!path.startsWith("/")) {
    throw new TmdbError("TMDB paths must begin with a slash.", "configuration");
  }

  const { apiKey, readAccessToken } = credentials();
  const locale = await getLocale();
  const query = new URLSearchParams({ language: LOCALE_TAGS[locale] });
  if (!readAccessToken && apiKey) query.set("api_key", apiKey);

  for (const [key, value] of Object.entries(parameters)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }

  const url = new URL(`${apiBase()}${path}?${query}`);
  // The URL carries path, language and every parameter, so it is a complete cache key.
  return tmdbCache(url.href, () => request<unknown>(url, readAccessToken, locale === "vi")) as Promise<T>;
}

// Results are shared between requests: treat them as read-only (copy before sorting).
// 60 entries: a full film record is a few hundred KB parsed, and an isolate has 128 MB.
const tmdbCache = memoCache<unknown>(60, 10 * 60_000);

export function getMoviePage(path: string, parameters: TmdbParameters = {}): Promise<MoviePageResponse> {
  return tmdbFetch<MoviePageResponse>(path, parameters);
}

export function imageUrl(path: string | null | undefined, size = "w500"): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

export function movieYear(date: string | null | undefined): string {
  return date?.slice(0, 4) || "—";
}

/** Genre names for TMDB genre ids, in the reader's language. */
export function movieGenres(ids: readonly number[] = [], names: Messages["genreNames"], limit = 2): string[] {
  return ids.slice(0, limit).map((id) => names[id]).filter((name): name is string => Boolean(name));
}

export function rating(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value.toFixed(1) : "NR";
}

export function formatRuntime(minutes: number | null | undefined, copy: Messages["common"]): string {
  if (!minutes || minutes < 1) return copy.runtimeTba;
  return copy.runtime(Math.floor(minutes / 60), minutes % 60);
}

/**
 * Posters and backdrops for films named elsewhere (Wikidata awards), keyed by TMDB id.
 * shortcut: capped at 12 films per page to stay well under the Workers subrequest limit.
 */
export async function getFilmArt(ids: (string | undefined)[]): Promise<Map<string, MovieSummary>> {
  const unique = Array.from(new Set(ids.filter((id): id is string => Boolean(id && /^\d+$/.test(id))))).slice(0, 12);
  const films = await Promise.all(unique.map((id) => tmdbFetch<MovieSummary>(`/movie/${id}`).catch(() => null)));
  return new Map(films.flatMap((film, index) => (film ? [[unique[index], film] as const] : [])));
}

/** Poster or portrait candidates so phones (96–190px slots) skip the w500 file. */
export function posterSrcSet(path: string | null | undefined): string | undefined {
  return path ? ["w185", "w342", "w500"].map((size) => `${imageUrl(path, size)} ${size.slice(1)}w`).join(", ") : undefined;
}

/** The entry block's poster: 96px beside the title on phones, about a quarter of the page on desktop. */
export const ENTRY_POSTER_SIZES = "(max-width: 860px) 96px, 320px";
