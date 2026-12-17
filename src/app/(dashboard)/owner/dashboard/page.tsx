import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Owner dashboard" };

export default function OwnerDashboardPage() {
  return (
    <Placeholder
      title="Dashboard"
      description="Today's bookings, occupancy and revenue for your venue."
    />
  );
}
