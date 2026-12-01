import { NextResponse, type NextRequest } from "next/server";

const locales = ["en", "am"] as const;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return NextResponse.next();

  const preferredLocale = request.headers
    .get("accept-language")
    ?.toLowerCase()
    .split(",")
    .some((language) => language.trim().startsWith("am"))
    ? "am"
    : "en";

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
