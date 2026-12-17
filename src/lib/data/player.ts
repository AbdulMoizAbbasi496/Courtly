/** Player data: private and per-user, so never cached. */
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export type PlayerBooking = {
  id: number; status: string; totalPaisa: number; createdAt: string; courtId: number; courtTitle: string;
  venueName: string; venueAddress: string; venuePhone: string | null; startsAt: string; endsAt: string; slotCount: number;
  upcoming: boolean;
};

const bookingSelect = sql`
  select b.id::int as "id", b.status, b.total_paisa as "totalPaisa", b.created_at::text as "createdAt",
         c.id::int as "courtId", c.title as "courtTitle", v.name as "venueName", v.address as "venueAddress", v.phone as "venuePhone",
         first.starts_at::text as "startsAt", last.ends_at::text as "endsAt", agg.n as "slotCount",
         first.starts_at > now() as upcoming
  from bookings b
  join lateral (select min(s.starts_at) as first_at, max(s.starts_at) as last_at, min(s.court_id) as court_id, count(*)::int as n
                from booking_slots bs join slots s on s.id = bs.slot_id where bs.booking_id = b.id) agg on true
  join slots first on first.court_id = agg.court_id and first.starts_at = agg.first_at
  join slots last on last.court_id = agg.court_id and last.starts_at = agg.last_at
  join courts c on c.id = agg.court_id
  join venues v on v.id = c.venue_id`;

export async function getPlayerBookings(userId: number, when: "upcoming" | "past") {
  const rows = await db.execute<PlayerBooking>(sql`
    ${bookingSelect}
    where b.player_id = ${userId} and ${when === "upcoming" ? sql`first.starts_at > now()` : sql`first.starts_at <= now()`}
    order by first.starts_at ${when === "upcoming" ? sql`asc` : sql`desc`}
    limit 50`);
  return [...rows];
}

/** A booking only if it belongs to this player. */
export async function getPlayerBooking(bookingId: number, userId: number): Promise<PlayerBooking | null> {
  const [row] = await db.execute<PlayerBooking>(sql`${bookingSelect} where b.id = ${bookingId} and b.player_id = ${userId}`);
  return row ?? null;
}

export async function getFavourites(userId: number) {
  const rows = await db.execute<{ id: number; title: string; venueName: string; locationName: string; pricePaisa: number; sportName: string; sportSlug: string }>(sql`
    select c.id::int as "id", c.title, v.name as "venueName", l.name as "locationName", c.base_price_paisa as "pricePaisa",
           s.name as "sportName", s.slug as "sportSlug"
    from favourites f join courts c on c.id = f.court_id join venues v on v.id = c.venue_id
    join locations l on l.id = c.location_id join sports s on s.id = c.sport_id
    where f.user_id = ${userId} order by f.created_at desc`);
  return [...rows];
}

export async function isFavourite(userId: number, courtId: number) {
  const [row] = await db.execute(sql`select 1 from favourites where user_id = ${userId} and court_id = ${courtId}`);
  return Boolean(row);
}

/** Whether the player may review this court (has played there) and their existing review. */
export async function getReviewEligibility(userId: number, courtId: number) {
  const [row] = await db.execute<{ played: boolean; rating: number | null; body: string | null }>(sql`
    select exists (
             select 1 from bookings b join booking_slots bs on bs.booking_id = b.id join slots s on s.id = bs.slot_id
             where b.player_id = ${userId} and b.status = 'played' and s.court_id = ${courtId}) as played,
           r.rating, r.body
    from (select 1) x left join reviews r on r.court_id = ${courtId} and r.user_id = ${userId}`);
  return row;
}

export async function getPlayerSummary(userId: number) {
  const [row] = await db.execute<{ upcoming: number; played: number; favourites: number; spent: number }>(sql`
    select
      (select count(*)::int from bookings b where b.player_id = ${userId} and b.status in ('reserved','confirmed')
         and exists (select 1 from booking_slots bs join slots s on s.id = bs.slot_id where bs.booking_id = b.id and s.starts_at > now())) as upcoming,
      (select count(*)::int from bookings where player_id = ${userId} and status = 'played') as played,
      (select count(*)::int from favourites where user_id = ${userId}) as favourites,
      (select coalesce(sum(total_paisa), 0)::int from bookings where player_id = ${userId} and status in ('confirmed','played')) as spent`);
  return row;
}
