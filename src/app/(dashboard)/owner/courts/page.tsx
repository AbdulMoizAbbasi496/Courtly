import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getOwnerCourts, getOwnerVenue } from "@/lib/data/owner";
import { formatPrice } from "@/lib/format";
import { setCourtStatus } from "../actions";

export const metadata: Metadata = { title: "My courts" };

export default function OwnerCourtsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Courts />
    </Suspense>
  );
}

async function Courts() {
  const session = await requireSession(["owner", "admin"], "/owner/courts");
  const venue = await getOwnerVenue(session.userId);
  if (!venue) return <EmptyState><Link href="/owner/dashboard" className="text-brand underline">Create your venue</Link> first.</EmptyState>;
  const courts = await getOwnerCourts(venue.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Courts">
        <Link href="/owner/courts/new" className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-emerald-800">Add a court</Link>
      </PageHeading>
      {courts.length === 0 ? (
        <EmptyState>No courts yet. Add your first court.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr><th className="p-3">Court</th><th className="p-3">Sport</th><th className="p-3">Price</th><th className="p-3">Upcoming slots</th><th className="p-3">Status</th><th className="p-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {courts.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-medium"><Link href={`/owner/courts/${c.id}/edit`} className="hover:underline">{c.title}</Link></td>
                  <td className="p-3">{c.sportName}</td>
                  <td className="p-3">{formatPrice(c.pricePaisa)}</td>
                  <td className="p-3">{c.bookedSlots} booked / {c.futureSlots}{c.futureSlots === 0 && <span className="ml-1 text-amber-700">(generate slots)</span>}</td>
                  <td className="p-3"><StatusBadge status={c.status} /></td>
                  <td className="p-3">
                    <form action={setCourtStatus.bind(null, c.id, c.status === "published" ? "draft" : "published")}>
                      <button type="submit" className="text-sm text-brand hover:underline">{c.status === "published" ? "Unpublish" : "Publish"}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
