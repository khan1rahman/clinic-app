import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === "/" ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    !pathname.endsWith("/")
  ) {
    return NextResponse.next();
  }

  const url = new URL(request.url);
  url.pathname = pathname.slice(0, -1);
  return NextResponse.redirect(url, 308);
}
