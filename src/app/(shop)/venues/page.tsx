import type { Metadata } from "next";
import Link from "next/link";
import { getVenues } from "@/lib/data/catalog";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Venues",
  description: "Approved padel, futsal, cricket and badminton venues on Courtly.",
};

/**
 * Venue directory: static (SSG). No request-time data, and getVenues() is
 * cached for hours and tagged "venues", so the whole page is prerendered
 * and only rebuilt when an admin approves or suspends a venue.
 */
export default async function VenuesPage() {
  const venues = await getVenues();
  const byCity = Map.groupBy(venues, (v) => v.cityName);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Venues</h1>
        <p className="text-zinc-600">{venues.length} approved venues.</p>
      </div>
      {[...byCity].map(([city, list]) => (
        <section key={city} aria-labelledby={`city-${city}`} className="flex flex-col gap-3">
          <h2 id={`city-${city}`} className="text-xl font-semibold">
            {city}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((v) => (
              <li key={v.id}>
                <Link href={`/venues/${v.slug}`} className="flex h-full flex-col gap-1 rounded-lg border border-zinc-200 p-4 hover:border-brand">
                  <span className="font-semibold">{v.name}</span>
                  <span className="text-sm text-zinc-600">{v.locationName}</span>
                  <span className="text-sm text-zinc-600">
                    {v.courtCount} courts · {v.sports.join(", ")}
                  </span>
                  {v.fromPaisa != null && <span className="mt-auto pt-1 text-sm font-medium">From {formatPrice(v.fromPaisa)} / hour</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
