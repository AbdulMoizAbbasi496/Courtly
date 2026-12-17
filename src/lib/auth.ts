import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession, type Role, type SessionPayload } from "@/lib/session";

/** Current session from the cookie (request-time; call inside <Suspense> in pages). */
export async function getSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Verifying the token reads the clock (expiry check). Mark this as
  // request-time work first, or Next.js rejects the time read while prerendering.
  await connection();
  return verifySession(token);
}

/** For Server Actions and pages: the session, or redirect to login. Checks role too. */
export async function requireSession(roles?: Role[], next = "/"): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (roles && !roles.includes(session.role)) redirect("/");
  return session;
}

export async function createSessionCookie(payload: SessionPayload) {
  (await cookies()).set(SESSION_COOKIE, await signSession(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}
