import { cookies, headers } from "next/headers";
import { cache } from "react";
import { isLocale, LOCALE_COOKIE, LOCALE_HEADER, localeFromAcceptLanguage, type Locale } from "./locale";
import { messages } from "./messages";

export { isLocale, LOCALE_COOKIE, LOCALES, type Locale } from "./locale";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", vi: "Tiếng Việt", ja: "日本語" };

/** BCP 47 tags used for Intl formatting and as TMDB's `language` parameter. */
export const LOCALE_TAGS: Record<Locale, string> = { en: "en-US", vi: "vi-VN", ja: "ja-JP" };

function buildFormats(locale: Locale) {
  const tag = LOCALE_TAGS[locale];
  const date = new Intl.DateTimeFormat(tag, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  const number = new Intl.NumberFormat(tag);
  const decimal = new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const money = new Intl.NumberFormat(tag, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const regions = new Intl.DisplayNames([tag], { type: "region" });
  const languages = new Intl.DisplayNames([tag], { type: "language" });
  const named = (names: Intl.DisplayNames, code: string) => {
    try {
      return names.of(code) ?? code;
    } catch {
      return code;
    }
  };
  return {
    date: (value: string | null | undefined) => (value ? date.format(new Date(value)) : ""),
    number: (value: number) => number.format(value),
    decimal: (value: number) => decimal.format(value),
    money: (value: number) => money.format(value),
    region: (code: string) => named(regions, code),
    language: (code: string) => named(languages, code),
  };
}

// Built once per isolate (Intl constructors are expensive), then shared by every request.
const formats = { en: buildFormats("en"), vi: buildFormats("vi"), ja: buildFormats("ja") };

export type Formats = ReturnType<typeof buildFormats>;

export const getLocale = cache(async (): Promise<Locale> => {
  // A language prefix in the URL (/vi/..., /ja/...) wins, so each language has its own indexable URL.
  const prefixed = (await headers()).get(LOCALE_HEADER);
  if (isLocale(prefixed)) return prefixed;
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return localeFromAcceptLanguage((await headers()).get("accept-language"));
});

/** Locale, its copy (`m`) and its formatters (`f`) for the current request. */
export const getI18n = cache(async () => {
  const locale = await getLocale();
  return { locale, m: messages[locale], f: formats[locale] };
});
