import { NotFoundView } from "@/components/not-found-view";

// Shown for a booking that does not exist AND for a booking that belongs to
// someone else (brief scenario 4). Both look identical on purpose, so a
// guessed URL does not reveal that the booking exists.
export default function BookingNotFound() {
  return (
    <NotFoundView
      title="Booking not found"
      message="We could not find this booking in your account."
      links={[{ href: "/account/bookings", label: "My bookings" }]}
    />
  );
}
