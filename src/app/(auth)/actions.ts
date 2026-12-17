"use server";

import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { clearSessionCookie, createSessionCookie } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { homeFor, safeNext, type Role } from "@/lib/session";

export type AuthState =
  | { error?: string; fieldErrors?: Record<string, string[] | undefined>; email?: string; values?: Record<string, string> }
  | undefined;

/** What the user typed (never the password), so the form can be refilled after an error. */
function typed(formData: FormData): Record<string, string> {
  return Object.fromEntries([...formData].filter(([k, v]) => k !== "password" && typeof v === "string" && !k.startsWith("$")) as [string, string][]);
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(200),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  phone: z.string().trim().max(20).optional(),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(200)
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/\d/, "Include a number"),
  role: z.enum(["player", "owner"]),
});

// Same cost as the seed. A dummy hash keeps response time equal for unknown emails.
const DUMMY_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.5HqZ1Xk3z8yI1e1Gq2c9Qe9s7l5K";

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, email: String(formData.get("email") ?? ""), values: typed(formData) };
  const { email, password } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = rateLimit(`login:${ip}:${email}`, 5, 15 * 60_000);
  if (!limit.ok) {
    return { error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfterMs / 60_000)} minutes.`, email };
  }

  const [user] = await db.execute<{ id: number; name: string; role: Role; passwordHash: string }>(sql`
    select id::int as "id", name, role, password_hash as "passwordHash" from users where email = ${email}`);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "Email or password is incorrect", email };

  await createSessionCookie({ userId: user.id, role: user.role, name: user.name });
  redirect(safeNext(formData.get("next"), homeFor(user.role)));
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, email: String(formData.get("email") ?? ""), values: typed(formData) };
  const { name, email, phone, password, role } = parsed.data;

  const hash = await bcrypt.hash(password, 10);
  const [user] = await db.execute<{ id: number }>(sql`
    insert into users (email, password_hash, name, phone, role)
    values (${email}, ${hash}, ${name}, ${phone || null}, ${role})
    on conflict (email) do nothing
    returning id::int as "id"`);
  if (!user) return { fieldErrors: { email: ["An account with this email already exists"] }, email, values: typed(formData) };

  await createSessionCookie({ userId: user.id, role, name });
  redirect(safeNext(formData.get("next"), homeFor(role)));
}

export async function logout() {
  await clearSessionCookie();
  redirect("/");
}
