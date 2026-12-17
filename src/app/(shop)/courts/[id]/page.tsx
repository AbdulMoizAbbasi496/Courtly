import { Suspense } from "react";
import { Placeholder } from "@/components/placeholder";

// Court details. Step 6: ISR + on-demand revalidation (cacheTag "court:<id>"),
// a CSR live slot grid, and reviews streamed inside <Suspense>.
export default function CourtPage(props: PageProps<"/courts/[id]">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading court…</p>}>
      <CourtDetails params={props.params} />
    </Suspense>
  );
}

async function CourtDetails({ params }: Pick<PageProps<"/courts/[id]">, "params">) {
  const { id } = await params;

  return (
    <Placeholder
      title={`Court ${id}`}
      description="Court photos, details, price, live slot grid and reviews."
      details={{ id }}
    />
  );
}
