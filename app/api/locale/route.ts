import { isLocale, LOCALE_COOKIE } from "@/lib/i18n";

/** GET /api/locale?l=vi: stores the language and returns to the page the visitor came from. */
export function GET(request: Request) {
  const url = new URL(request.url);
  const locale = url.searchParams.get("l");

  // Only redirect back to our own origin; anything else goes home.
  let target = new URL("/", url);
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const from = new URL(referer);
      if (from.origin === url.origin) target = from;
    } catch {
      // Malformed referer: fall back to home.
    }
  }

  const response = new Response(null, { status: 303, headers: { Location: target.toString() } });
  if (isLocale(locale)) {
    response.headers.append("Set-Cookie", `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  return response;
}
