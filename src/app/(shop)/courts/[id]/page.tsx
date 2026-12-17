import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/skeletons";
import { Placeholder } from "@/components/placeholder";
import { parseId } from "@/lib/ids";

// Court details. Step 6: ISR + on-demand revalidation (cacheTag "court:<id>"),
// a CSR live slot grid, and reviews streamed inside <Suspense>.
export default function CourtPage(props: PageProps<"/courts/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CourtDetails params={props.params} />
    </Suspense>
  );
}

async function CourtDetails({ params }: Pick<PageProps<"/courts/[id]">, "params">) {
  const courtId = parseId((await params).id);
  // Step 6 also calls notFound() when no published court has this id.
  if (courtId === null) notFound();

  return (
    <Placeholder
      title={`Court ${courtId}`}
      description="Court photos, details, price, live slot grid and reviews."
      details={{ id: String(courtId) }}
    />
  );
}
