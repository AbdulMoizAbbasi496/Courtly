import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getAdminVenues } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { setVenueStatus } from "../actions";

export const metadata: Metadata = { title: "Venues" };

const FILTERS = { pending: "Pending", approved: "Approved", suspended: "Suspended", all: "All" } as const;
type Filter = keyof typeof FILTERS;

export default function AdminVenuesPage(props: PageProps<"/admin/venues">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Venues searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Venues({ searchParams }: Pick<PageProps<"/admin/venues">, "searchParams">) {
  await requireSession(["admin"], "/admin/venues");
  const sp = await searchParams;
  const filter: Filter = typeof sp.status === "string" && sp.status in FILTERS ? (sp.status as Filter) : "all";
  const venues = await getAdminVenues(filter);

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Venues" />
      <nav aria-label="Filter venues" className="flex flex-wrap gap-2">
        {Object.entries(FILTERS).map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/venues?status=${key}`}
            aria-current={key === filter ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${key === filter ? "border-brand bg-brand text-brand-foreground" : "border-zinc-300"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {venues.length === 0 ? (
        <EmptyState>No venues here.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr>
                <th className="p-3">Venue</th>
                <th className="p-3">Owner</th>
                <th className="p-3">Courts</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Status</th>
                <th className="p-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {venues.map((v) => (
                <tr key={v.id}>
                  <td className="p-3">
                    <span className="font-medium">{v.name}</span>
                    <span className="block text-xs text-zinc-500">{v.locationName}, {v.cityName}</span>
                  </td>
                  <td className="p-3">
                    {v.ownerName}
                    <span className="block text-xs text-zinc-500">{v.ownerEmail}</span>
                  </td>
                  <td className="p-3">{v.courts}</td>
                  <td className="p-3">{formatDate(v.createdAt)}</td>
                  <td className="p-3"><StatusBadge status={v.status} /></td>
                  <td className="p-3">
                    <div className="flex gap-3">
                      {v.status !== "approved" && (
                        <form action={setVenueStatus.bind(null, v.id, "approved")}>
                          <button type="submit" className="text-sm text-brand hover:underline">Approve</button>
                        </form>
                      )}
                      {v.status !== "suspended" && (
                        <form action={setVenueStatus.bind(null, v.id, "suspended")}>
                          <button type="submit" className="text-sm text-red-700 hover:underline">Suspend</button>
                        </form>
                      )}
                    </div>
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
