import { isLocale, LOCALE_COOKIE, splitLocalePath } from "@/lib/locale";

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
      if (from.origin === url.origin) {
        target = from;
        // Leave /vi/... or /ja/... for the bare path, or the prefix would override the new choice.
        target.pathname = splitLocalePath(from.pathname).path;
      }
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
