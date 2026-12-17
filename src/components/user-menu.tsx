import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/session";

function GuestLinks() {
  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      <Link href="/login" className="rounded-md px-3 py-2 text-zinc-700 hover:bg-zinc-100">
        Log in
      </Link>
      <Link href="/register" className="rounded-md bg-brand px-3 py-2 text-brand-foreground hover:bg-emerald-800">
        Sign up
      </Link>
    </div>
  );
}

async function SessionLinks() {
  const session = await getSession();
  if (!session) return <GuestLinks />;
  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      <Link href={homeFor(session.role)} className="rounded-md px-3 py-2 text-zinc-700 hover:bg-zinc-100">
        {session.name.split(" ")[0] || "My account"}
        {session.role !== "player" && <span className="ml-1 text-xs uppercase text-brand">{session.role}</span>}
      </Link>
      <form action={logout}>
        <button type="submit" className="rounded-md border border-zinc-300 px-3 py-2 text-zinc-700 hover:bg-zinc-100">
          Log out
        </button>
      </form>
    </div>
  );
}

/**
 * Reads the session cookie (request-time), so it streams inside <Suspense>;
 * the static header shell shows guest links until it resolves.
 */
export function UserMenu() {
  return (
    <Suspense fallback={<GuestLinks />}>
      <SessionLinks />
    </Suspense>
  );
}
