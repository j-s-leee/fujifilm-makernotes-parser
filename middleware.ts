import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { updateSession } from "@/lib/supabase/middleware";

const handleI18nRouting = createMiddleware(routing);

/** Vulnerability scanners probing for WordPress, PHP, dotfiles, backups, etc. */
const SCANNER_PATH =
  /(?:^|\/)(?:wp-[^/]*|wordpress|cgi-bin|phpmyadmin|\.(?!well-known(?:\/|$))[^/]*)(?:\/|$)|\.(?:php\d?|aspx?|jsp|cgi|env|sql|bak|ini|zip|gz|tar|rar|7z)$/i;

/** The only pages that read the session on the server. */
const SERVER_AUTH_PATH = /^\/(?:[a-z]{2}\/)?admin(?:\/|$)/;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (SCANNER_PATH.test(pathname)) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "public, max-age=86400" },
    });
  }

  // SEO files: skip i18n middleware entirely
  if (
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/ads.txt"
  ) {
    return NextResponse.next();
  }
  // Locale-prefixed SEO files (e.g. /ko/robots.txt) → rewrite to root
  if (pathname.endsWith("/robots.txt") || pathname.endsWith("/sitemap.xml")) {
    const file = "/" + pathname.split("/").pop();
    return NextResponse.rewrite(new URL(file, request.url));
  }

  const response = handleI18nRouting(request);
  // Other pages are static and refresh the session in the browser; route
  // handlers refresh it themselves.
  if (SERVER_AUTH_PATH.test(pathname)) {
    await updateSession(request, response);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|logo|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
