import Link from "next/link";
import { CourtGrid } from "@/components/court-card";
import { getFeaturedCourts, getLocations, getPlatformStats, getSports } from "@/lib/data/catalog";

/**
 * Home page: ISR. Everything here comes from "use cache" functions with a
 * 60 s lifetime (featured courts, counters) or days (sports, cities), so the
 * whole page is prerendered and refreshed in the background at most once a
 * minute. revalidateTag("home" | "courts") refreshes it on demand.
 */
export default async function HomePage() {
  const [featured, stats, sports, locations] = await Promise.all([
    getFeaturedCourts(6),
    getPlatformStats(),
    getSports(),
    getLocations(),
  ]);
  const cities = locations.filter((l) => l.depth === 0);

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-5 py-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand">Courtly</p>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Book padel, futsal and sports courts near you.
        </h1>
        <p className="max-w-2xl text-lg text-zinc-600">
          See live slot availability across venues in your city and book in seconds.
        </p>
        <p className="text-sm text-zinc-600">
          <strong className="text-foreground">{stats.courts.toLocaleString()}</strong> courts at{" "}
          <strong className="text-foreground">{stats.venues}</strong> venues in{" "}
          <strong className="text-foreground">{stats.cities}</strong> cities
        </p>
        {/* Plain GET form: works without JavaScript and lands on /courts?q=... */}
        <form action="/courts" className="flex max-w-xl gap-2" role="search">
          <label htmlFor="home-search" className="sr-only">
            Search courts
          </label>
          <input
            id="home-search"
            name="q"
            type="search"
            placeholder="Try: padel DHA Lahore"
            className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800"
          >
            Search
          </button>
        </form>
      </section>

      <section aria-labelledby="sports-heading" className="flex flex-col gap-4">
        <h2 id="sports-heading" className="text-xl font-semibold">
          Browse by sport
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {sports.map((sport) => (
            <li key={sport.slug}>
              <Link
                href={`/courts?sport=${sport.slug}`}
                className="block rounded-lg border border-zinc-200 p-4 font-medium hover:border-brand"
              >
                {sport.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cities-heading" className="flex flex-col gap-4">
        <h2 id="cities-heading" className="text-xl font-semibold">
          Browse by city
        </h2>
        <ul className="flex flex-wrap gap-3">
          {cities.map((city) => (
            <li key={city.slug}>
              <Link
                href={`/explore/${city.slug}`}
                className="block rounded-full border border-zinc-200 px-4 py-2 hover:border-brand"
              >
                {city.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="featured-heading" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 id="featured-heading" className="text-xl font-semibold">
              Top-rated courts
            </h2>
            <Link href="/courts?sort=rating" className="text-sm text-brand hover:underline">
              See all
            </Link>
          </div>
          <CourtGrid courts={featured} />
        </section>
      )}
    </div>
  );
}
