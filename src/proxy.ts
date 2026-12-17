import { NextResponse, type NextRequest } from "next/server";
import { homeFor, SESSION_COOKIE, verifySession, type Role } from "@/lib/session";

/**
 * Proxy (formerly middleware): runs before every matched request.
 * - Protects /account (any user), /owner (owner, admin), /admin (admin):
 *   no session -> redirect to /login?next=<path>; wrong role -> 403-style redirect home.
 * - Logged-in users visiting /login or /register go to their dashboard.
 * Pages and Server Actions check the session again (defence in depth).
 */
const AREAS: { prefix: string; roles: Role[] }[] = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/owner", roles: ["owner", "admin"] },
  { prefix: "/account", roles: ["player", "owner", "admin"] },
];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/login" || pathname === "/register") {
    return session ? NextResponse.redirect(new URL(homeFor(session.role), request.url)) : NextResponse.next();
  }

  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));
  if (area) {
    if (!session) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
    if (!area.roles.includes(session.role)) {
      return NextResponse.redirect(new URL(homeFor(session.role), request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/owner/:path*", "/admin/:path*", "/login", "/register"],
};
