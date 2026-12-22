/** Admin data: platform-wide, private, request-time (not cached). */
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function getPlatformOverview() {
  const [row] = await db.execute<{
    users: number; owners: number; venues: number; pendingVenues: number; courts: number;
    bookings30: number; revenue30: number; cancelRate30: number;
  }>(sql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from users where role = 'owner') as owners,
      (select count(*)::int from venues) as venues,
      (select count(*)::int from venues where status = 'pending') as "pendingVenues",
      (select count(*)::int from courts where status = 'published') as courts,
      (select count(*)::int from bookings where created_at > now() - interval '30 days') as "bookings30",
      (select coalesce(sum(total_paisa), 0)::int from bookings
         where status in ('confirmed', 'played') and created_at > now() - interval '30 days') as "revenue30",
      (select coalesce(round(100.0 * count(*) filter (where status = 'cancelled') / nullif(count(*), 0), 1), 0)::float8
         from bookings where created_at > now() - interval '30 days') as "cancelRate30"`);
  return row;
}

export type AdminVenueRow = {
  id: number; slug: string; name: string; status: "pending" | "approved" | "suspended";
  ownerName: string; ownerEmail: string; locationName: string; cityName: string; courts: number; createdAt: string;
};

export async function getAdminVenues(status: "pending" | "approved" | "suspended" | "all") {
  const rows = await db.execute<AdminVenueRow>(sql`
    select v.id::int as "id", v.slug, v.name, v.status, u.name as "ownerName", u.email as "ownerEmail",
           l.name as "locationName", city.name as "cityName",
           (select count(*)::int from courts c where c.venue_id = v.id) as courts, v.created_at::text as "createdAt"
    from venues v join users u on u.id = v.owner_id
    join locations l on l.id = v.location_id join locations city on city.id = l.parent_id
    ${status === "all" ? sql`` : sql`where v.status = ${status}`}
    order by v.status = 'pending' desc, v.created_at desc`);
  return [...rows];
}

/** Reports: bookings and revenue by city and sport, plus top venues (last 30 days). */
export async function getReports() {
  const [bySport, byCity, topVenues] = await Promise.all([
    db.execute<{ label: string; bookings: number; revenue: number }>(sql`
      select sp.name as label, count(distinct b.id)::int as bookings,
             coalesce(sum(bs.unit_price_paisa) filter (where b.status in ('confirmed','played')), 0)::int as revenue
      from bookings b join booking_slots bs on bs.booking_id = b.id join slots s on s.id = bs.slot_id
      join courts c on c.id = s.court_id join sports sp on sp.id = c.sport_id
      where b.created_at > now() - interval '30 days' group by sp.name order by bookings desc`),
    db.execute<{ label: string; bookings: number; revenue: number }>(sql`
      select city.name as label, count(distinct b.id)::int as bookings,
             coalesce(sum(bs.unit_price_paisa) filter (where b.status in ('confirmed','played')), 0)::int as revenue
      from bookings b join booking_slots bs on bs.booking_id = b.id join slots s on s.id = bs.slot_id
      join courts c on c.id = s.court_id join locations l on l.id = c.location_id join locations city on city.id = l.parent_id
      where b.created_at > now() - interval '30 days' group by city.name order by bookings desc`),
    db.execute<{ label: string; bookings: number; revenue: number }>(sql`
      select v.name as label, count(distinct b.id)::int as bookings,
             coalesce(sum(bs.unit_price_paisa) filter (where b.status in ('confirmed','played')), 0)::int as revenue
      from bookings b join booking_slots bs on bs.booking_id = b.id join slots s on s.id = bs.slot_id
      join courts c on c.id = s.court_id join venues v on v.id = c.venue_id
      where b.created_at > now() - interval '30 days' group by v.id order by revenue desc limit 10`),
  ]);
  return { bySport: [...bySport], byCity: [...byCity], topVenues: [...topVenues] };
}

/** Moderation: published listings matching a search, and the latest reviews. */
export async function getModerationQueue(q: string) {
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const [listings, reviews] = await Promise.all([
    db.execute<{ id: number; title: string; venue: string; city: string }>(sql`
      select c.id::int as "id", c.title, v.name as venue, city.name as city
      from courts c join venues v on v.id = c.venue_id
      join locations l on l.id = c.location_id join locations city on city.id = l.parent_id
      where c.status = 'published' and (c.title || ' ' || v.name) ilike ${like}
      order by c.created_at desc nulls last, c.id limit 10`),
    db.execute<{ id: number; courtId: number; rating: number; body: string; author: string; title: string; createdAt: string }>(sql`
      select r.id::int as "id", r.court_id::int as "courtId", r.rating, r.body, u.name as author, c.title, r.created_at::text as "createdAt"
      from reviews r join users u on u.id = r.user_id join courts c on c.id = r.court_id
      order by r.created_at desc, r.id desc limit 15`),
  ]);
  return { listings: [...listings], reviews: [...reviews] };
}
