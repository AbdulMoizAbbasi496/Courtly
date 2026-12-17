import { Suspense } from "react";
import { DetailSkeleton } from "@/components/skeletons";
import { Placeholder } from "@/components/placeholder";

// Step 8 adds the ownership check: owners can only edit their own courts.
export default function EditCourtPage(props: PageProps<"/owner/courts/[id]/edit">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EditCourt params={props.params} />
    </Suspense>
  );
}

async function EditCourt({ params }: Pick<PageProps<"/owner/courts/[id]/edit">, "params">) {
  const { id } = await params;

  return (
    <Placeholder
      title={`Edit court ${id}`}
      description="Update details, price and photos, or press Publish now."
      details={{ id }}
    />
  );
}
