import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, LOCALE_HEADER, splitLocalePath } from "@/lib/locale";

// AI training crawlers render every page; turning them away here costs a tiny call instead of a full render.
const AI_CRAWLER_UA = /meta-externalagent|GPTBot|ClaudeBot|CCBot|Bytespider|PerplexityBot|Amazonbot/i;

export function proxy(request: NextRequest) {
  if (AI_CRAWLER_UA.test(request.headers.get("user-agent") ?? "")) {
    return new NextResponse("AI crawlers are not allowed.", { status: 403 });
  }

  // /vi/... and /ja/... are the same routes in another language: serve them internally from the bare
  // path, and remember the language so the (unprefixed) links on the page keep it.
  const { locale, path } = splitLocalePath(request.nextUrl.pathname);
  const headers = new Headers(request.headers);
  headers.delete(LOCALE_HEADER); // only this proxy may set it
  if (!locale) return NextResponse.next({ request: { headers } });

  headers.set(LOCALE_HEADER, locale);
  const url = request.nextUrl.clone();
  url.pathname = path;
  const response = NextResponse.rewrite(url, { request: { headers } });
  response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  return response;
}

export const config = {
  // Static files skip the check; robots.txt must stay readable so crawlers can see the rules.
  matcher: ["/((?!_next/static|_next/image|favicon.svg|robots.txt).*)"],
};
