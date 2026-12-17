import type { Metadata } from "next";
import Link from "next/link";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "My courts" };

export default function OwnerCourtsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Placeholder title="Courts" description="Your courts, their prices and status." />
      <Link
        href="/owner/courts/new"
        className="w-fit rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800"
      >
        Add a court
      </Link>
    </div>
  );
}
