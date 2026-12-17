import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { PageHeading, StatTile } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getPlayerSummary } from "@/lib/data/player";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "My account" };

// Private data: request-time SSR inside <Suspense>, never cached.
export default function AccountPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const session = await requireSession(undefined, "/account");
  const s = await getPlayerSummary(session.userId);
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title={`Hi, ${session.name.split(" ")[0]}`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Upcoming bookings" value={s.upcoming} />
        <StatTile label="Games played" value={s.played} />
        <StatTile label="Saved courts" value={s.favourites} />
        <StatTile label="Total spent" value={formatPrice(s.spent)} />
      </div>
      <div className="flex gap-3">
        <Link href="/courts" className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-emerald-800">
          Book a court
        </Link>
        <Link href="/account/bookings" className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:border-brand">
          My bookings
        </Link>
      </div>
    </div>
  );
}
