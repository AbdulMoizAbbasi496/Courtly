/**
 * Stateless session: a signed JWT (HS256, jose) in an httpOnly cookie.
 * No database call needed to read it, so proxy.ts can check roles cheaply.
 * Used by proxy.ts and server code; never import into Client Components.
 */
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "courtly_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type Role = "player" | "owner" | "admin";
export type SessionPayload = { userId: number; role: Role; name: string };

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    const { userId, role, name } = payload as Partial<SessionPayload>;
    if (typeof userId !== "number" || !["player", "owner", "admin"].includes(role as string)) return null;
    return { userId, role: role as Role, name: String(name ?? "") };
  } catch {
    return null;
  }
}

/** Only same-site relative paths are allowed as ?next= (prevents open redirects). */
export function safeNext(next: unknown, fallback = "/"): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

export function homeFor(role: Role): string {
  return role === "admin" ? "/admin" : role === "owner" ? "/owner/dashboard" : "/account";
}
