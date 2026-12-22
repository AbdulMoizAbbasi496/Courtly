import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CourtGrid } from "@/components/court-card";
import { CourtGridSkeleton } from "@/components/skeletons";
import { courtsUrl, parseCourtFilters } from "@/lib/catalog-params";
import { getLocations, getSports, searchCourts } from "@/lib/data/catalog";
import { CourtFiltersForm, Pagination } from "./_components/filters";

/**
 * Catalogue: /courts?q=&sport=&city=&area=&min=&max=&sort=&page=
 *
 * Rendering: the heading is static (prerendered shell). searchParams are
 * request-time data, so results render inside <Suspense>; the query itself
 * is cached per filter combination for 60 s (ISR) and tagged "courts", so
 * an owner's edit can invalidate it on demand.
 */
export const metadata: Metadata = {
  title: "Find a court",
  description: "Search padel, futsal, indoor cricket and badminton courts by city, area, sport and price.",
  alternates: { canonical: "/courts" },
};

export default function CourtsPage(props: PageProps<"/courts">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Find a court</h1>
      <Suspense fallback={<CourtGridSkeleton />}>
        <CourtsResults searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function CourtsResults({ searchParams }: Pick<PageProps<"/courts">, "searchParams">) {
  const filters = parseCourtFilters(await searchParams);
  const [result, sports, locations] = await Promise.all([searchCourts(filters), getSports(), getLocations()]);

  return (
    <div className="flex flex-col gap-6">
      <CourtFiltersForm filters={filters} sports={sports} locations={locations} />
      <h2 className="sr-only">Results</h2>
      <p className="text-sm text-zinc-600" aria-live="polite">
        {result.total.toLocaleString()} {result.total === 1 ? "court" : "courts"}
        {filters.q && (
          <>
            {" "}
            matching <strong>&ldquo;{filters.q}&rdquo;</strong>
          </>
        )}
      </p>
      {result.courts.length > 0 ? (
        <CourtGrid courts={result.courts} />
      ) : result.total > 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-600">
          There is no page {filters.page}.{" "}
          <Link href={courtsUrl({ ...filters, page: 1, after: null })} className="text-brand underline">
            Go to the first page
          </Link>
        </p>
      ) : (
        <p className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-600">
          No courts match these filters. Try another area or a wider price range.
        </p>
      )}
      <Pagination filters={filters} pageCount={result.pageCount} nextCursor={result.nextCursor} />
    </div>
  );
}
