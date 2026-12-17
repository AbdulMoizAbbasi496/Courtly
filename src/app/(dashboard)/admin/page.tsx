import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { PageHeading, StatTile } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getPlatformOverview } from "@/lib/data/admin";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireSession(["admin"], "/admin");
  const o = await getPlatformOverview();
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Platform overview" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Users (owners)" value={`${o.users} (${o.owners})`} />
        <StatTile label="Venues" value={o.venues} />
        <StatTile label="Published courts" value={o.courts.toLocaleString()} />
        <StatTile label="Venues awaiting approval" value={o.pendingVenues} />
        <StatTile label="Bookings, last 30 days" value={o.bookings30.toLocaleString()} />
        <StatTile label="Revenue, last 30 days" value={formatPrice(o.revenue30)} />
        <StatTile label="Cancellation rate" value={`${o.cancelRate30}%`} />
      </div>
      {o.pendingVenues > 0 && (
        <Link href="/admin/venues?status=pending" className="self-start rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-emerald-800">
          Review {o.pendingVenues} pending {o.pendingVenues === 1 ? "venue" : "venues"}
        </Link>
      )}
    </div>
  );
}
