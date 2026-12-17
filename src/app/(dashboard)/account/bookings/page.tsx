import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "My bookings" };

export default function BookingsPage() {
  return (
    <Placeholder
      title="My bookings"
      description="Every booking you have made, newest first, with its status."
    />
  );
}
