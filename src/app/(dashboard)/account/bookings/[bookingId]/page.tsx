import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { Placeholder } from "@/components/placeholder";
import { parseId } from "@/lib/ids";

// Step 8 adds the ownership check: a booking that is not yours returns 404.
export default function BookingPage(props: PageProps<"/account/bookings/[bookingId]">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <BookingDetails params={props.params} />
    </Suspense>
  );
}

async function BookingDetails({
  params,
}: Pick<PageProps<"/account/bookings/[bookingId]">, "params">) {
  const bookingId = parseId((await params).bookingId);
  // Step 8 also calls notFound() when the booking is missing OR belongs to
  // another player, so both cases look the same to the visitor.
  if (bookingId === null) notFound();

  return (
    <Placeholder
      title={`Booking ${bookingId}`}
      description="Court, date, slot time, price and status of this booking."
      details={{ bookingId: String(bookingId) }}
    />
  );
}
