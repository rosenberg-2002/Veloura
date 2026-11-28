import { NextResponse, type NextRequest } from "next/server";

// AI training crawlers render every page; turning them away here costs a tiny call instead of a full render.
const AI_CRAWLER_UA = /meta-externalagent|GPTBot|ClaudeBot|CCBot|Bytespider|PerplexityBot|Amazonbot/i;

export function proxy(request: NextRequest) {
  if (AI_CRAWLER_UA.test(request.headers.get("user-agent") ?? "")) {
    return new NextResponse("AI crawlers are not allowed.", { status: 403 });
  }
  return NextResponse.next();
}

export const config = {
  // Static files skip the check; robots.txt must stay readable so crawlers can see the rules.
  matcher: ["/((?!_next/static|_next/image|favicon.svg|robots.txt).*)"],
};
