import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Venues" };

export default function AdminVenuesPage() {
  return (
    <Placeholder
      title="Venues"
      description="Approve pending venues, or suspend venues that break the rules."
    />
  );
}
