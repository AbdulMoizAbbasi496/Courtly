/**
 * Public catalogue data (courts, venues, locations, sports).
 *
 * Caching (Next.js 16 Cache Components):
 * - Functions marked "use cache" are cached on the server and their results
 *   can be part of the prerendered page. cacheLife sets how long; cacheTag
 *   labels the entry so a mutation can invalidate exactly what changed:
 *     "courts"        any court list (catalogue, explore, home)
 *     "court:<id>"    one court page
 *     "venues"        venue lists
 *     "venue:<slug>"  one venue storefront
 * - Server Components query this layer directly; they never fetch our own
 *   Route Handlers (brief constraint 7a).
 * - Raw SQL (Drizzle's sql template, always parameterised) keeps the queries
 *   readable for the EXPLAIN ANALYZE work in Step 13. bigint ids and
 *   aggregates are cast to int/float8 so the driver returns numbers.
 */
import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { PAGE_SIZE, type CourtFilters } from "@/lib/catalog-params";

/**
 * ISR as the brief asks ("revalidate every 60 s") = the built-in "minutes"
 * profile: revalidate 60 s, expire 1 h, client stale 5 min. A custom profile
 * with stale < 5 min would be excluded from the instant app shell and force
 * a Suspense boundary around every use (see docs/decisions.md).
 */
const ISR_60S = "minutes";

export type CourtCard = {
  id: number;
  title: string;
  pricePaisa: number;
  indoor: boolean;
  sportSlug: string;
  sportName: string;
  venueName: string;
  venueSlug: string;
  locationName: string;
  cityName: string;
  avgRating: number | null;
  reviewCount: number;
  imageUrl: string | null;
};

// Shared SELECT for court cards: one query returns cards with venue, sport,
// location and rating (no N+1: ratings come from one grouped subquery).
const cardSelect = sql`
  select c.id::int as "id", c.title, c.base_price_paisa as "pricePaisa", c.indoor,
         s.slug as "sportSlug", s.name as "sportName",
         v.name as "venueName", v.slug as "venueSlug",
         l.name as "locationName", city.name as "cityName",
         r.avg_rating::float8 as "avgRating", coalesce(r.review_count, 0)::int as "reviewCount",
         (select i.url from court_images i where i.court_id = c.id order by i.position limit 1) as "imageUrl"
  from courts c
  join venues v on v.id = c.venue_id and v.status = 'approved'
  join sports s on s.id = c.sport_id
  join locations l on l.id = c.location_id
  join locations city on city.id = l.parent_id
  left join (
    select court_id, avg(rating) as avg_rating, count(*) as review_count
    from reviews group by court_id
  ) r on r.court_id = c.id`;

// ------------------------------------------------------------ reference data

export async function getSports() {
  "use cache";
  cacheLife("days");
  cacheTag("sports");
  return db.execute<{ id: number; slug: string; name: string }>(
    sql`select id::int as "id", slug, name from sports order by id`,
  );
}

export type LocationNode = { id: number; slug: string; name: string; path: string; depth: number; parentId: number | null };

export async function getLocations(): Promise<LocationNode[]> {
  "use cache";
  cacheLife("days");
  cacheTag("locations");
  return db.execute<LocationNode>(sql`
    select id::int as "id", slug, name, path, depth, parent_id::int as "parentId"
    from locations order by depth, name`);
}

// ------------------------------------------------------------ catalogue

export type CourtSearchResult = { courts: CourtCard[]; total: number; page: number; pageCount: number };

/**
 * /courts search. Runs with request-time filters but caches each distinct
 * filter combination (ISR 60 s), tagged "courts" for on-demand invalidation.
 * Pagination is OFFSET-based for now; Step 13 compares it with keyset.
 */
export async function searchCourts(filters: CourtFilters): Promise<CourtSearchResult> {
  "use cache";
  cacheLife(ISR_60S);
  cacheTag("courts");

  const where: SQL[] = [sql`c.status = 'published'`];
  for (const word of filters.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)) {
    const like = `%${word.replace(/[%_\\]/g, "\\$&")}%`;
    where.push(sql`(c.title || ' ' || v.name || ' ' || l.name || ' ' || city.name || ' ' || s.name) ilike ${like}`);
  }
  if (filters.sport) where.push(sql`s.slug = ${filters.sport}`);
  if (filters.city) where.push(sql`city.slug = ${filters.city}`);
  if (filters.area) where.push(sql`l.slug = ${filters.area}`);
  if (filters.minPaisa != null) where.push(sql`c.base_price_paisa >= ${filters.minPaisa}`);
  if (filters.maxPaisa != null) where.push(sql`c.base_price_paisa <= ${filters.maxPaisa}`);
  const whereSql = sql.join(where, sql` and `);

  const orderBy = {
    recommended: sql`coalesce(r.review_count, 0) desc, c.id`,
    price_asc: sql`c.base_price_paisa asc, c.id`,
    price_desc: sql`c.base_price_paisa desc, c.id`,
    rating: sql`r.avg_rating desc nulls last, r.review_count desc, c.id`,
    newest: sql`c.created_at desc nulls last, c.id`, // matches courts_published_created_idx
  }[filters.sort];

  const offset = (filters.page - 1) * PAGE_SIZE;
  const [courts, [{ total }]] = await Promise.all([
    db.execute<CourtCard>(sql`${cardSelect} where ${whereSql} order by ${orderBy} limit ${PAGE_SIZE} offset ${offset}`),
    db.execute<{ total: number }>(sql`
      select count(*)::int as total
      from courts c
      join venues v on v.id = c.venue_id and v.status = 'approved'
      join sports s on s.id = c.sport_id
      join locations l on l.id = c.location_id
      join locations city on city.id = l.parent_id
      where ${whereSql}`),
  ]);

  return { courts: [...courts], total, page: filters.page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Home page: highest-rated courts with enough reviews (ISR 60 s). */
export async function getFeaturedCourts(limit = 6): Promise<CourtCard[]> {
  "use cache";
  cacheLife(ISR_60S);
  cacheTag("courts", "home");
  const rows = await db.execute<CourtCard>(sql`
    ${cardSelect}
    where c.status = 'published' and r.review_count >= 2
    order by r.avg_rating desc, r.review_count desc, c.id
    limit ${limit}`);
  return [...rows];
}

/** Home page counters (ISR 60 s). */
export async function getPlatformStats() {
  "use cache";
  cacheLife(ISR_60S);
  cacheTag("courts", "venues", "home");
  const [row] = await db.execute<{ courts: number; venues: number; cities: number }>(sql`
    select
      (select count(*)::int from courts c join venues v on v.id = c.venue_id
         where c.status = 'published' and v.status = 'approved') as courts,
      (select count(*)::int from venues where status = 'approved') as venues,
      (select count(*)::int from locations where depth = 0) as cities`);
  return row;
}

// ------------------------------------------------------------ one court

export type CourtDetail = CourtCard & {
  description: string;
  surface: string | null;
  slotMinutes: number;
  venueAddress: string;
  venuePhone: string | null;
  opensAt: number;
  closesAt: number;
  locationPath: string;
  updatedAt: string;
  images: { url: string; position: number }[];
};

/** Court page data. Tagged per court so an edit revalidates only that page. */
export async function getCourt(id: number): Promise<CourtDetail | null> {
  "use cache";
  cacheLife("hours"); // long-lived: changes arrive through on-demand revalidation
  cacheTag("courts", `court:${id}`);
  const [court] = await db.execute<CourtDetail>(sql`
    select card.*, c.description, c.surface, c.slot_minutes as "slotMinutes",
           v.address as "venueAddress", v.phone as "venuePhone",
           v.opens_at as "opensAt", v.closes_at as "closesAt",
           l.path as "locationPath", c.updated_at::text as "updatedAt",
           coalesce((select json_agg(json_build_object('url', i.url, 'position', i.position) order by i.position)
                     from court_images i where i.court_id = c.id), '[]'::json) as images
    from (${cardSelect} where c.id = ${id} and c.status = 'published') card
    join courts c on c.id = card.id
    join venues v on v.id = c.venue_id
    join locations l on l.id = c.location_id`);
  return court ?? null;
}

/**
 * Reviews are NOT cached: the court page streams them in a <Suspense>
 * boundary at request time, so a slow reviews query never blocks the
 * prerendered court shell (brief: "streamed SSR inside static page").
 */
export async function getCourtReviews(courtId: number, limit = 10) {
  const rows = await db.execute<{ id: number; rating: number; body: string; createdAt: string; author: string }>(sql`
    select r.id::int as "id", r.rating, r.body, r.created_at::text as "createdAt",
           split_part(u.name, ' ', 1) as author
    from reviews r join users u on u.id = r.user_id
    where r.court_id = ${courtId}
    order by r.created_at desc
    limit ${limit}`);
  return [...rows];
}

// ------------------------------------------------------------ explore (locations)

/** Resolves /explore/<city>[/<area>[/<sport>]] to filters, or null if unknown. */
export async function resolveExplorePath(path: string[]) {
  const [citySlug, second, third, ...rest] = path;
  if (!citySlug || rest.length) return null;
  const [locations, sports] = await Promise.all([getLocations(), getSports()]);
  const city = locations.find((l) => l.depth === 0 && l.slug === citySlug);
  if (!city) return null;
  const sportBySlug = (slug?: string) => sports.find((s) => s.slug === slug);
  const area = second ? locations.find((l) => l.parentId === city.id && l.slug === second) : undefined;

  // /explore/lahore/padel is allowed too (city + sport, no area).
  if (second && !area) {
    const sport = sportBySlug(second);
    if (!sport || third) return null;
    return { city, area: null, sport, areas: locations.filter((l) => l.parentId === city.id) };
  }
  const sport = third ? sportBySlug(third) : undefined;
  if (third && !sport) return null;
  return { city, area: area ?? null, sport: sport ?? null, areas: locations.filter((l) => l.parentId === city.id) };
}

// ------------------------------------------------------------ venues

export type VenueCard = {
  id: number;
  slug: string;
  name: string;
  locationName: string;
  cityName: string;
  courtCount: number;
  sports: string[];
  fromPaisa: number | null;
};

export async function getVenues(): Promise<VenueCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("venues");
  const rows = await db.execute<VenueCard>(sql`
    select v.id::int as "id", v.slug, v.name, l.name as "locationName", city.name as "cityName",
           count(c.id)::int as "courtCount",
           coalesce(array_agg(distinct s.name) filter (where s.name is not null), '{}') as sports,
           min(c.base_price_paisa)::int as "fromPaisa"
    from venues v
    join locations l on l.id = v.location_id
    join locations city on city.id = l.parent_id
    left join courts c on c.venue_id = v.id and c.status = 'published'
    left join sports s on s.id = c.sport_id
    where v.status = 'approved'
    group by v.id, l.name, city.name
    order by city.name, v.name`);
  return [...rows];
}

export type VenueDetail = {
  id: number;
  slug: string;
  name: string;
  description: string;
  address: string;
  phone: string | null;
  opensAt: number;
  closesAt: number;
  locationName: string;
  cityName: string;
  locationPath: string;
  courts: CourtCard[];
};

/** Venue storefront (ISR 60 s, tagged per venue). */
export async function getVenue(slug: string): Promise<VenueDetail | null> {
  "use cache";
  cacheLife(ISR_60S);
  cacheTag("venues", `venue:${slug}`);
  const [venue] = await db.execute<Omit<VenueDetail, "courts">>(sql`
    select v.id::int as "id", v.slug, v.name, v.description, v.address, v.phone,
           v.opens_at as "opensAt", v.closes_at as "closesAt",
           l.name as "locationName", city.name as "cityName", l.path as "locationPath"
    from venues v
    join locations l on l.id = v.location_id
    join locations city on city.id = l.parent_id
    where v.slug = ${slug} and v.status = 'approved'`);
  if (!venue) return null;
  const courts = await db.execute<CourtCard>(sql`
    ${cardSelect} where c.venue_id = ${venue.id} and c.status = 'published' order by s.name, c.title`);
  return { ...venue, courts: [...courts] };
}

/** Venue slugs for generateStaticParams (pre-build the busiest storefronts). */
export async function getTopVenueSlugs(limit = 10) {
  "use cache";
  cacheLife("hours");
  cacheTag("venues");
  const rows = await db.execute<{ slug: string }>(sql`
    select v.slug from venues v join courts c on c.venue_id = v.id
    where v.status = 'approved' group by v.id order by count(*) desc limit ${limit}`);
  return rows.map((r) => r.slug);
}

// ------------------------------------------------------------ SEO

/** Everything the sitemap lists (cached for hours). */
export async function getSitemapData() {
  "use cache";
  cacheLife("hours");
  cacheTag("courts", "venues");
  const [courts, venues] = await Promise.all([
    db.execute<{ id: number; updatedAt: string }>(sql`
      select c.id::int as "id", c.updated_at::text as "updatedAt" from courts c
      join venues v on v.id = c.venue_id and v.status = 'approved'
      where c.status = 'published' order by c.id`),
    db.execute<{ slug: string }>(sql`select slug from venues where status = 'approved' order by id`),
  ]);
  return { courts: [...courts], venues: venues.map((v) => v.slug) };
}
