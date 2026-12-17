import { Suspense } from "react";
import { CourtGridSkeleton } from "@/components/skeletons";
import { Placeholder } from "@/components/placeholder";

// Catch-all location browsing: /explore/lahore, /explore/lahore/dha,
// /explore/lahore/dha/padel. Step 6: ISR, top-level cities pre-built with
// generateStaticParams, deeper paths generated on first request.
export default function ExplorePage(props: PageProps<"/explore/[...path]">) {
  return (
    <Suspense fallback={<CourtGridSkeleton />}>
      <ExploreContent params={props.params} />
    </Suspense>
  );
}

async function ExploreContent({ params }: Pick<PageProps<"/explore/[...path]">, "params">) {
  const { path } = await params;

  return (
    <Placeholder
      title={`Courts in ${path.join(" / ")}`}
      description="Courts for this city, area and sport."
      details={{ path: JSON.stringify(path) }}
    />
  );
}
