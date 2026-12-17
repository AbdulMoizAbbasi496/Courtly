import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/skeletons";
import { PageHeading } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getSports } from "@/lib/data/catalog";
import { CourtForm } from "../../_components/owner-forms";

export const metadata: Metadata = { title: "Add a court" };

export default function NewCourtPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Add a court" />
      <Suspense fallback={<FormSkeleton />}>
        <NewCourt />
      </Suspense>
    </div>
  );
}

async function NewCourt() {
  await requireSession(["owner"], "/owner/courts/new");
  const sports = await getSports();
  return (
    <CourtForm
      sports={sports.map((s) => ({ value: s.id, label: s.name }))}
      initial={{ title: "", sportId: "", description: "", price: "", surface: "", indoor: false, slotMinutes: 60, published: false }}
    />
  );
}
