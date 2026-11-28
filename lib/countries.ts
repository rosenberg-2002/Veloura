/**
 * Film-producing countries offered in the Discover filter (ISO 3166-1 alpha-2).
 * Names come from Intl.DisplayNames in the reader's language, so no TMDB request is needed.
 * shortcut: a curated list, not TMDB's full /configuration/countries; extend it if readers ask for more.
 */
export const FILM_COUNTRIES = [
  "AR", "AU", "BE", "BR", "CA", "CN", "DE", "DK", "EG", "ES", "FI", "FR", "GB", "HK", "ID", "IE", "IN", "IR",
  "IT", "JP", "KR", "MX", "MY", "NG", "NL", "NO", "NZ", "PH", "PL", "RU", "SE", "TH", "TR", "TW", "US", "VN", "ZA",
] as const;

export function isFilmCountry(value: string): boolean {
  return (FILM_COUNTRIES as readonly string[]).includes(value);
}
