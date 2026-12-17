import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getPlayerBookings, type PlayerBooking } from "@/lib/data/player";
import { formatDate, formatPrice, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "My bookings" };

export default function MyBookingsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Bookings />
    </Suspense>
  );
}

async function Bookings() {
  const session = await requireSession(undefined, "/account/bookings");
  const [upcoming, past] = await Promise.all([
    getPlayerBookings(session.userId, "upcoming"),
    getPlayerBookings(session.userId, "past"),
  ]);
  return (
    <div className="flex flex-col gap-8">
      <PageHeading title="My bookings" />
      <BookingList
        title="Upcoming"
        bookings={upcoming}
        empty={
          <>
            No upcoming games.{" "}
            <Link href="/courts" className="text-brand underline">
              Find a court
            </Link>
          </>
        }
      />
      <BookingList title="Past" bookings={past} empty="No past bookings yet." />
    </div>
  );
}

function BookingList({ title, bookings, empty }: { title: string; bookings: PlayerBooking[]; empty: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {bookings.length === 0 ? (
        <EmptyState>{empty}</EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200">
          {bookings.map((b) => (
            <li key={b.id}>
              <Link href={`/account/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 hover:bg-zinc-50">
                <span>
                  <span className="font-medium">{b.courtTitle}</span> · {b.venueName}
                  <span className="block text-sm text-zinc-600">
                    {formatDate(b.startsAt)}, {formatTime(b.startsAt)}–{formatTime(b.endsAt)}
                  </span>
                </span>
                <span className="flex items-center gap-3 text-sm">
                  {formatPrice(b.totalPaisa)} <StatusBadge status={b.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
