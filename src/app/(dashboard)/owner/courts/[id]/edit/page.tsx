import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/skeletons";
import { PageHeading, StatusBadge } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getSports } from "@/lib/data/catalog";
import { getCourtImages, getOwnerCourt } from "@/lib/data/owner";
import { storageConfigured } from "@/lib/storage";
import { parseId } from "@/lib/ids";
import { CourtForm, DeleteCourt, ImageManager, SlotGenerator } from "../../../_components/owner-forms";

export const metadata: Metadata = { title: "Edit court" };

export default function EditCourtPage(props: PageProps<"/owner/courts/[id]/edit">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EditCourt params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function EditCourt({ params, searchParams }: Pick<PageProps<"/owner/courts/[id]/edit">, "params" | "searchParams">) {
  const session = await requireSession(["owner"], "/owner/courts");
  const id = parseId((await params).id);
  // Ownership is part of the query: another owner's court id is simply "not found".
  const court = id === null ? null : await getOwnerCourt(id, session.userId);
  if (!court) notFound();
  const [sports, images, { created }] = await Promise.all([getSports(), getCourtImages(court.id), searchParams]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeading title={court.title}>
        <div className="flex items-center gap-3">
          <StatusBadge status={court.status} />
          {court.status === "published" && <Link href={`/courts/${court.id}`} className="text-sm text-brand hover:underline">View public page</Link>}
        </div>
      </PageHeading>
      {created && <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">Court created. Now generate slots so players can book it.</p>}
      <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4">
        <h2 className="font-semibold">Availability</h2>
        <p className="text-sm text-zinc-600">Creates slots from your opening hours. Existing slots and bookings are kept.</p>
        <SlotGenerator courtId={court.id} />
      </section>
      <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4">
        <h2 className="font-semibold">Photos</h2>
        <ImageManager courtId={court.id} images={images} enabled={storageConfigured()} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Details</h2>
        <CourtForm
          sports={sports.map((s) => ({ value: s.id, label: s.name }))}
          initial={{
            id: court.id, title: court.title, sportId: court.sportId, description: court.description,
            price: court.basePricePaisa / 100, surface: court.surface ?? "", indoor: court.indoor,
            slotMinutes: court.slotMinutes, published: court.status === "published",
          }}
        />
      </section>
      <section className="flex flex-col gap-3 border-t border-zinc-200 pt-6">
        <h2 className="font-semibold text-red-800">Danger zone</h2>
        <DeleteCourt courtId={court.id} />
      </section>
    </div>
  );
}
