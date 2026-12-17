import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/skeletons";
import { PageHeading, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getPlayerBooking } from "@/lib/data/player";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { parseId } from "@/lib/ids";
import { CancelBooking } from "../../_components/cancel-booking";

export const metadata: Metadata = { title: "Booking" };

export default function BookingPage(props: PageProps<"/account/bookings/[bookingId]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Booking params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Booking({ params, searchParams }: Pick<PageProps<"/account/bookings/[bookingId]">, "params" | "searchParams">) {
  const id = parseId((await params).bookingId);
  if (id === null) notFound();
  const session = await requireSession(undefined, `/account/bookings/${id}`);
  // Scoped to the logged-in player: someone else's booking id is "not found".
  const booking = await getPlayerBooking(id, session.userId);
  if (!booking) notFound();
  const { new: isNew } = await searchParams;
  const canCancel = ["reserved", "confirmed"].includes(booking.status) && booking.upcoming;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {isNew && booking.status === "reserved" && (
        <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          Booked! Your slot is reserved. The venue will confirm it shortly.
        </p>
      )}
      <PageHeading title={`Booking #${booking.id}`}>
        <StatusBadge status={booking.status} />
      </PageHeading>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border border-zinc-200 p-4 text-sm">
        <dt className="text-zinc-500">Court</dt>
        <dd>
          <Link href={`/courts/${booking.courtId}`} className="font-medium hover:underline">
            {booking.courtTitle}
          </Link>
        </dd>
        <dt className="text-zinc-500">Venue</dt>
        <dd>{booking.venueName}</dd>
        <dt className="text-zinc-500">Address</dt>
        <dd>{booking.venueAddress}</dd>
        {booking.venuePhone && (
          <>
            <dt className="text-zinc-500">Phone</dt>
            <dd>{booking.venuePhone}</dd>
          </>
        )}
        <dt className="text-zinc-500">When</dt>
        <dd>
          {formatDate(booking.startsAt)}, {formatTime(booking.startsAt)}–{formatTime(booking.endsAt)} ({booking.slotCount}{" "}
          {booking.slotCount === 1 ? "slot" : "slots"})
        </dd>
        <dt className="text-zinc-500">Total</dt>
        <dd className="font-semibold">
          {formatPrice(booking.totalPaisa)} <span className="font-normal text-zinc-500">(pay at the venue)</span>
        </dd>
        <dt className="text-zinc-500">Booked on</dt>
        <dd>{formatDate(booking.createdAt)}</dd>
      </dl>
      {canCancel && <CancelBooking bookingId={booking.id} />}
      <Link href="/account/bookings" className="text-sm text-brand hover:underline">
        ← All bookings
      </Link>
    </div>
  );
}
