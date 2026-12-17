import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading, StatTile, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getLocations } from "@/lib/data/catalog";
import { getOwnerStats, getOwnerVenue } from "@/lib/data/owner";
import { formatPrice } from "@/lib/format";
import { VenueForm } from "../_components/owner-forms";

export const metadata: Metadata = { title: "Owner dashboard" };

// Private, per-owner data: rendered at request time (SSR), never cached.
export default function OwnerDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const session = await requireSession(["owner", "admin"], "/owner/dashboard");
  const venue = await getOwnerVenue(session.userId);

  if (!venue) {
    if (session.role === "admin") return <EmptyState>Admins do not own venues. Use the admin area.</EmptyState>;
    const locations = await getLocations();
    const cities = new Map(locations.filter((l) => l.depth === 0).map((c) => [c.id, c.name]));
    const areas = locations
      .filter((l) => l.depth === 1)
      .map((a) => ({ value: a.id, label: `${a.name}, ${cities.get(a.parentId ?? 0)}` }))
      .sort((a, b) => a.label.localeCompare(b.label));
    return (
      <div className="flex flex-col gap-6">
        <PageHeading title="List your venue" />
        <p className="max-w-xl text-sm text-zinc-600">Tell players about your venue. An admin reviews it before it appears on Courtly; you can add courts meanwhile.</p>
        <VenueForm areas={areas} />
      </div>
    );
  }

  const stats = await getOwnerStats(venue.id);
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title={venue.name}>
        <StatusBadge status={venue.status} />
      </PageHeading>
      {venue.status !== "approved" && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          {venue.status === "pending" ? "Your venue is waiting for admin approval. Players cannot see it yet." : "Your venue is suspended. Contact support."}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Courts (published)" value={`${stats.courts} (${stats.published})`} />
        <StatTile label="Upcoming bookings" value={stats.upcoming} />
        <StatTile label="Waiting for confirmation" value={stats.pending} />
        <StatTile label="Revenue, last 30 days" value={formatPrice(stats.revenue30)} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/owner/courts/new" className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-emerald-800">Add a court</Link>
        <Link href="/owner/bookings" className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:border-brand">Manage bookings</Link>
        {venue.status === "approved" && (
          <Link href={`/venues/${venue.slug}`} className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:border-brand">View public page</Link>
        )}
      </div>
    </div>
  );
}
