import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Bookings" };

export default function OwnerBookingsPage() {
  return (
    <Placeholder
      title="Bookings"
      description="Incoming bookings for your courts. Confirm, mark played or mark no-show."
    />
  );
}
