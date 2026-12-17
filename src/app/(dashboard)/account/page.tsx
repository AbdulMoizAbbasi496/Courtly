import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <Placeholder
      title="My account"
      description="Upcoming bookings, profile details and recent activity."
    />
  );
}
