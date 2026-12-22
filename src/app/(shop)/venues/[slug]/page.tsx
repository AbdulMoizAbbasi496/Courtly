import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CourtGrid } from "@/components/court-card";
import { DetailSkeleton } from "@/components/skeletons";
import { getTopVenueSlugs, getVenue } from "@/lib/data/catalog";

/**
 * Venue storefront. Also served at /v/<slug> through the rewrite in
 * next.config.ts.
 *
 * Rendering: ISR. The 10 busiest venues are pre-built (generateStaticParams);
 * others render on first visit and are then cached. getVenue() is cached for
 * 60 s and tagged "venue:<slug>" for on-demand revalidation.
 */
export async function generateStaticParams() {
  const slugs = await getTopVenueSlugs(10);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/venues/[slug]">): Promise<Metadata> {
  const venue = await getVenue((await props.params).slug.toLowerCase());
  if (!venue) return { title: "Venue not found", robots: { index: false } };
  const title = `${venue.name}, ${venue.locationName} ${venue.cityName}`;
  return {
    title,
    description: `${venue.description} ${venue.courts.length} courts. Book online with live availability.`,
    alternates: { canonical: `/venues/${venue.slug}` },
    openGraph: { images: "/opengraph-image", title, url: `/venues/${venue.slug}` },
  };
}

export default function VenuePage(props: PageProps<"/venues/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <VenueDetails params={props.params} />
    </Suspense>
  );
}

async function VenueDetails({ params }: Pick<PageProps<"/venues/[slug]">, "params">) {
  const { slug } = await params;
  const venue = await getVenue(slug.toLowerCase());
  if (!venue) notFound();
  const [citySlug, areaSlug] = venue.locationPath.split("/");
  const hours = (h: number) => (h === 24 ? "midnight" : `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`);

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Breadcrumb" className="text-sm text-zinc-600">
        <Link href={`/explore/${citySlug}`} className="hover:underline">
          {venue.cityName}
        </Link>{" "}
        /{" "}
        <Link href={`/explore/${citySlug}/${areaSlug}`} className="hover:underline">
          {venue.locationName}
        </Link>
      </nav>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{venue.name}</h1>
        <p className="max-w-2xl text-zinc-600">{venue.description}</p>
        <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-zinc-500">Address</dt>
          <dd>{venue.address}</dd>
          <dt className="text-zinc-500">Hours</dt>
          <dd>
            {hours(venue.opensAt)} – {hours(venue.closesAt)} (weekends from 9 am)
          </dd>
          {venue.phone && (
            <>
              <dt className="text-zinc-500">Phone</dt>
              <dd>
                <a href={`tel:${venue.phone.replace(/\s/g, "")}`} className="hover:underline">
                  {venue.phone}
                </a>
              </dd>
            </>
          )}
        </dl>
      </header>
      <section aria-labelledby="courts-heading" className="flex flex-col gap-3">
        <h2 id="courts-heading" className="text-xl font-semibold">
          {venue.courts.length} courts
        </h2>
        <CourtGrid courts={venue.courts} />
      </section>
    </div>
  );
}
