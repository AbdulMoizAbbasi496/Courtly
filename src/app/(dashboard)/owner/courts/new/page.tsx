import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Add a court" };

export default function NewCourtPage() {
  return (
    <Placeholder
      title="Add a court"
      description="Name, sport, location, price per slot, opening hours and photos."
    />
  );
}
