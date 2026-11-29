import type { Metadata } from "next";
import { getLocale } from "./i18n";
import { LOCALES, localizedPath, type Locale } from "./locale";

export const SITE_URL = "https://veloura-cine.vercel.app";

const OG_LOCALES: Record<Locale, string> = { en: "en_US", vi: "vi_VN", ja: "ja_JP" };

/** Absolute URL of a path in a language. */
export function siteUrl(path: string, locale: Locale = "en"): string {
  return `${SITE_URL}${localizedPath(path, locale)}`;
}

/**
 * Canonical URL and hreflang alternates for a page, so Google indexes each language separately.
 * shortcut: query strings (filters, pages) are dropped, so filtered listings point at the base list;
 * add them per page if those variants should rank on their own.
 */
export async function pageMetadata(path: string, extra: Metadata = {}): Promise<Metadata> {
  const locale = await getLocale();
  const languages = Object.fromEntries(LOCALES.map((code) => [code, siteUrl(path, code)]));
  return {
    ...extra,
    alternates: { canonical: siteUrl(path, locale), languages: { ...languages, "x-default": siteUrl(path) } },
    openGraph: {
      siteName: "Veloura",
      locale: OG_LOCALES[locale],
      url: siteUrl(path, locale),
      ...(typeof extra.title === "string" ? { title: extra.title } : {}),
      ...(typeof extra.description === "string" ? { description: extra.description } : {}),
      ...extra.openGraph,
    },
  };
}
