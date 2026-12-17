import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <Placeholder
      title="Platform overview"
      description="Users, venues, bookings and revenue across Courtly."
    />
  );
}
