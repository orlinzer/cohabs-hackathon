import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "cohabs_session";

export function proxy(request: NextRequest) {
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/feed/:path*",
    "/home/:path*",
    "/chat/:path*",
    "/perks/:path*",
    "/matches/:path*",
    "/explore/:path*",
    "/meetups/:path*",
    "/onboarding/:path*",
    "/pantry/:path*",
    "/catalog/:path*",
    "/batch/:path*",
    "/account/:path*",
    "/join/:path*",
    "/dashboard/:path*",
    "/admin/:path*",
  ],
};
