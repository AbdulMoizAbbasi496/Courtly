import { Suspense } from "react";
import { DetailSkeleton } from "@/components/skeletons";
import { Placeholder } from "@/components/placeholder";

// Venue storefront. Also served at /v/<slug> through the rewrite in
// next.config.ts. Step 6: ISR every 60 s, tagged "venue:<slug>".
export default function VenuePage(props: PageProps<"/venues/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <VenueDetails params={props.params} />
    </Suspense>
  );
}

async function VenueDetails({ params }: Pick<PageProps<"/venues/[slug]">, "params">) {
  const { slug } = await params;

  return (
    <Placeholder
      title={`Venue: ${slug}`}
      description="Venue profile, location, opening hours and its courts."
      details={{ slug }}
    />
  );
}
