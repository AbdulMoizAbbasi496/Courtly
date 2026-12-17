import { Suspense } from "react";
import { CourtGridSkeleton } from "@/components/skeletons";
import { Placeholder } from "@/components/placeholder";

// Catalogue: /courts?q=&sport=&city=&date=&min=&max=&sort=&page=
// searchParams are request-time data, so they are read inside <Suspense>.
// Step 6 adds cached data (ISR + on-demand revalidation by tag).
export default function CourtsPage(props: PageProps<"/courts">) {
  return (
    <Suspense fallback={<CourtGridSkeleton />}>
      <CourtsResults searchParams={props.searchParams} />
    </Suspense>
  );
}

async function CourtsResults({ searchParams }: Pick<PageProps<"/courts">, "searchParams">) {
  const params = await searchParams;
  const details = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, String(value)]),
  );

  return (
    <Placeholder
      title="Find a court"
      description="Search, filter by sport, city, date and price, sort and paginate."
      details={details}
    />
  );
}
