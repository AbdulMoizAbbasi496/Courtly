import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CourtGrid } from "@/components/court-card";
import { CourtGridSkeleton } from "@/components/skeletons";
import { courtsUrl, parseCourtFilters } from "@/lib/catalog-params";
import { getLocations, getSports, resolveExplorePath, searchCourts } from "@/lib/data/catalog";

/**
 * Catch-all location browsing: /explore/lahore, /explore/lahore/dha,
 * /explore/lahore/dha/padel and /explore/lahore/padel.
 *
 * Rendering: the three city pages are pre-built at build time
 * (generateStaticParams); deeper paths are rendered on first request and
 * then served from the cache. Data is cached for 60 s (ISR) and tagged.
 */
export async function generateStaticParams() {
  const locations = await getLocations();
  return locations.filter((l) => l.depth === 0).map((city) => ({ path: [city.slug] }));
}

export async function generateMetadata(props: PageProps<"/explore/[...path]">): Promise<Metadata> {
  const { path } = await props.params;
  const match = await resolveExplorePath(path.map((p) => p.toLowerCase()));
  if (!match) return { title: "Not found", robots: { index: false } };
  const place = match.area ? `${match.area.name}, ${match.city.name}` : match.city.name;
  const what = match.sport ? `${match.sport.name} courts` : "Sports courts";
  return {
    title: `${what} in ${place}`,
    description: `Find and book ${what.toLowerCase()} in ${place}. Compare prices, ratings and live availability on Courtly.`,
    alternates: { canonical: `/explore/${path.join("/").toLowerCase()}` },
  };
}

export default function ExplorePage(props: PageProps<"/explore/[...path]">) {
  return (
    <Suspense fallback={<CourtGridSkeleton />}>
      <ExploreContent params={props.params} />
    </Suspense>
  );
}

async function ExploreContent({ params }: Pick<PageProps<"/explore/[...path]">, "params">) {
  const { path } = await params;
  const match = await resolveExplorePath(path.map((p) => p.toLowerCase()));
  if (!match) notFound();
  const { city, area, sport, areas } = match;

  const filters = parseCourtFilters({ city: city.slug, area: area?.slug, sport: sport?.slug });
  const [result, sports, locations] = await Promise.all([searchCourts(filters), getSports(), getLocations()]);
  const cities = locations.filter((l) => l.depth === 0);

  const place = area ? `${area.name}, ${city.name}` : city.name;
  const base = area ? `/explore/${city.slug}/${area.slug}` : `/explore/${city.slug}`;
  const chip = (active: boolean) =>
    `block rounded-full border px-3 py-1 text-sm ${active ? "border-brand bg-brand text-brand-foreground" : "border-zinc-300 hover:border-brand"}`;

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-sm text-zinc-600">
        <ol className="flex flex-wrap gap-1">
          <li>
            <Link href={`/explore/${city.slug}`} className="hover:underline">
              {city.name}
            </Link>
            {area && " /"}
          </li>
          {area && (
            <li>
              <Link href={`/explore/${city.slug}/${area.slug}`} className="hover:underline">
                {area.name}
              </Link>
            </li>
          )}
        </ol>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {sport ? `${sport.name} courts` : "Courts"} in {place}
      </h1>

      <div className="flex flex-col gap-3">
        <ul aria-label="Cities" className="flex flex-wrap gap-2">
          {cities.map((c) => (
            <li key={c.slug}>
              <Link href={`/explore/${c.slug}`} className={chip(c.slug === city.slug)} aria-current={c.slug === city.slug ? "page" : undefined}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
        <ul aria-label="Areas" className="flex flex-wrap gap-2">
          {areas.map((a) => (
            <li key={a.slug}>
              <Link href={`/explore/${city.slug}/${a.slug}${sport ? `/${sport.slug}` : ""}`} className={chip(a.slug === area?.slug)}>
                {a.name}
              </Link>
            </li>
          ))}
        </ul>
        <ul aria-label="Sports" className="flex flex-wrap gap-2">
          {sports.map((s) => (
            <li key={s.slug}>
              <Link href={s.slug === sport?.slug ? base : `${base}/${s.slug}`} className={chip(s.slug === sport?.slug)}>
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-sm text-zinc-600">{result.total.toLocaleString()} courts</p>
      {result.courts.length > 0 ? (
        <CourtGrid courts={result.courts} />
      ) : (
        <p className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-600">
          No {sport ? sport.name.toLowerCase() : ""} courts in {place} yet.
        </p>
      )}
      {result.total > result.courts.length && (
        <Link href={courtsUrl(filters)} className="self-center rounded-md border border-zinc-300 px-4 py-2 text-sm hover:border-brand">
          See all {result.total.toLocaleString()} courts with filters →
        </Link>
      )}
    </div>
  );
}
