import { Suspense } from "react";
import { Placeholder } from "@/components/placeholder";

// Step 8 adds the ownership check: a booking that is not yours returns 404.
export default function BookingPage(props: PageProps<"/account/bookings/[bookingId]">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading booking…</p>}>
      <BookingDetails params={props.params} />
    </Suspense>
  );
}

async function BookingDetails({
  params,
}: Pick<PageProps<"/account/bookings/[bookingId]">, "params">) {
  const { bookingId } = await params;

  return (
    <Placeholder
      title={`Booking ${bookingId}`}
      description="Court, date, slot time, price and status of this booking."
      details={{ bookingId }}
    />
  );
}
