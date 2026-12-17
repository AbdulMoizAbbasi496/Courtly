import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getOwnerBookings, getOwnerVenue } from "@/lib/data/owner";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { updateBookingStatus } from "../actions";

export const metadata: Metadata = { title: "Bookings" };

const FILTERS = { upcoming: "Upcoming", past: "Past", all: "All" } as const;
type Filter = keyof typeof FILTERS;

const ACTIONS: Record<string, { to: "confirmed" | "played" | "no_show" | "cancelled"; label: string }[]> = {
  reserved: [{ to: "confirmed", label: "Confirm" }, { to: "cancelled", label: "Cancel" }],
  confirmed: [{ to: "played", label: "Mark played" }, { to: "no_show", label: "No-show" }, { to: "cancelled", label: "Cancel" }],
};

export default function OwnerBookingsPage(props: PageProps<"/owner/bookings">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Bookings searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Bookings({ searchParams }: Pick<PageProps<"/owner/bookings">, "searchParams">) {
  const session = await requireSession(["owner", "admin"], "/owner/bookings");
  const venue = await getOwnerVenue(session.userId);
  if (!venue) return <EmptyState>No venue yet.</EmptyState>;
  const sp = await searchParams;
  const filter: Filter = typeof sp.show === "string" && sp.show in FILTERS ? (sp.show as Filter) : "upcoming";
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));
  const { rows, hasMore } = await getOwnerBookings(venue.id, filter, page);

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Bookings" />
      <nav aria-label="Filter bookings" className="flex gap-2">
        {Object.entries(FILTERS).map(([key, label]) => (
          <Link key={key} href={`/owner/bookings?show=${key}`} aria-current={key === filter ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${key === filter ? "border-brand bg-brand text-brand-foreground" : "border-zinc-300"}`}>{label}</Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState>No bookings here.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr><th className="p-3">#</th><th className="p-3">When</th><th className="p-3">Court</th><th className="p-3">Player</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 text-zinc-500">{b.id}</td>
                  <td className="p-3">{formatDate(b.startsAt)}, {formatTime(b.startsAt)}–{formatTime(b.endsAt)}</td>
                  <td className="p-3">{b.courtTitle}</td>
                  <td className="p-3">{b.playerName}{b.playerPhone && <span className="block text-xs text-zinc-500">{b.playerPhone}</span>}</td>
                  <td className="p-3">{formatPrice(b.totalPaisa)}</td>
                  <td className="p-3"><StatusBadge status={b.status} /></td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      {(ACTIONS[b.status] ?? []).map((a) => (
                        <form key={a.to} action={updateBookingStatus.bind(null, b.id, a.to)}>
                          <button type="submit" className={`text-sm hover:underline ${a.to === "cancelled" ? "text-red-700" : "text-brand"}`}>{a.label}</button>
                        </form>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex justify-between text-sm">
        {page > 1 ? <Link href={`/owner/bookings?show=${filter}&page=${page - 1}`} className="text-brand hover:underline">← Newer</Link> : <span />}
        {hasMore && <Link href={`/owner/bookings?show=${filter}&page=${page + 1}`} className="text-brand hover:underline">More →</Link>}
      </div>
    </div>
  );
}
