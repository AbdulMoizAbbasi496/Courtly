import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return (
    <Placeholder
      title="Reports"
      description="Reported listings and reviews to review or remove."
    />
  );
}
