/** Pure locale helpers (no request APIs), shared by server code and tests. */
export const LOCALES = ["en", "vi", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** First supported language in an Accept-Language header, else English. */
export function localeFromAcceptLanguage(header: string | null): Locale {
  for (const part of (header ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return "en";
}

export const LOCALE_COOKIE = "veloura-locale";
/** Set by proxy.ts when the URL carries a language prefix; it outranks the cookie. */
export const LOCALE_HEADER = "x-veloura-locale";

/** English lives at the bare path (existing URLs keep working); other languages get a prefix. */
export function localizedPath(path: string, locale: Locale): string {
  if (locale === "en") return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** "/vi/movie/1" → { locale: "vi", path: "/movie/1" }; unprefixed paths have no locale. */
export function splitLocalePath(pathname: string): { locale: Locale | null; path: string } {
  const match = /^\/([a-z]{2})(\/.*)?$/.exec(pathname);
  if (match && match[1] !== "en" && isLocale(match[1])) return { locale: match[1], path: match[2] || "/" };
  return { locale: null, path: pathname };
}
