/**
 * Owner dashboard data. Per-user and private, so never cached: every query
 * is scoped by the owner's venue id, which comes from the session.
 */
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export type OwnerVenue = { id: number; slug: string; name: string; status: "pending" | "approved" | "suspended"; locationName: string; opensAt: number; closesAt: number };

export async function getOwnerVenue(ownerId: number): Promise<OwnerVenue | null> {
  const [venue] = await db.execute<OwnerVenue>(sql`
    select v.id::int as "id", v.slug, v.name, v.status, l.name as "locationName", v.opens_at as "opensAt", v.closes_at as "closesAt"
    from venues v join locations l on l.id = v.location_id
    where v.owner_id = ${ownerId} order by v.id limit 1`);
  return venue ?? null;
}

export async function getOwnerStats(venueId: number) {
  const [row] = await db.execute<{ courts: number; published: number; upcoming: number; revenue30: number; pending: number }>(sql`
    select
      (select count(*)::int from courts where venue_id = ${venueId}) as courts,
      (select count(*)::int from courts where venue_id = ${venueId} and status = 'published') as published,
      (select count(distinct b.id)::int from bookings b join booking_slots bs on bs.booking_id = b.id
         join slots s on s.id = bs.slot_id join courts c on c.id = s.court_id
         where c.venue_id = ${venueId} and b.status in ('reserved', 'confirmed') and s.starts_at > now()) as upcoming,
      (select count(distinct b.id)::int from bookings b join booking_slots bs on bs.booking_id = b.id
         join slots s on s.id = bs.slot_id join courts c on c.id = s.court_id
         where c.venue_id = ${venueId} and b.status = 'reserved' and s.starts_at > now()) as pending,
      (select coalesce(sum(bs.unit_price_paisa), 0)::int from bookings b join booking_slots bs on bs.booking_id = b.id
         join slots s on s.id = bs.slot_id join courts c on c.id = s.court_id
         where c.venue_id = ${venueId} and b.status in ('confirmed', 'played')
           and s.starts_at > now() - interval '30 days') as "revenue30"`);
  return row;
}

export type OwnerCourtRow = {
  id: number; title: string; sportName: string; pricePaisa: number; status: "draft" | "published";
  futureSlots: number; bookedSlots: number; updatedAt: string;
};

export async function getOwnerCourts(venueId: number): Promise<OwnerCourtRow[]> {
  const rows = await db.execute<OwnerCourtRow>(sql`
    select c.id::int as "id", c.title, s.name as "sportName", c.base_price_paisa as "pricePaisa", c.status,
           count(sl.id) filter (where sl.starts_at > now())::int as "futureSlots",
           count(sl.id) filter (where sl.starts_at > now() and sl.status = 'booked')::int as "bookedSlots",
           c.updated_at::text as "updatedAt"
    from courts c join sports s on s.id = c.sport_id
    left join slots sl on sl.court_id = c.id
    where c.venue_id = ${venueId}
    group by c.id, s.name order by c.id`);
  return [...rows];
}

export type OwnerCourt = {
  id: number; venueId: number; venueSlug: string; title: string; description: string; sportId: number;
  basePricePaisa: number; surface: string | null; indoor: boolean; slotMinutes: number; status: "draft" | "published";
};

/** A court only if it belongs to this owner (ownership enforced in SQL). */
export async function getOwnerCourt(courtId: number, ownerId: number): Promise<OwnerCourt | null> {
  const [court] = await db.execute<OwnerCourt>(sql`
    select c.id::int as "id", c.venue_id::int as "venueId", v.slug as "venueSlug", c.title, c.description,
           c.sport_id::int as "sportId", c.base_price_paisa as "basePricePaisa", c.surface, c.indoor,
           c.slot_minutes as "slotMinutes", c.status
    from courts c join venues v on v.id = c.venue_id
    where c.id = ${courtId} and v.owner_id = ${ownerId}`);
  return court ?? null;
}

export type OwnerBookingRow = {
  id: number; status: string; totalPaisa: number; createdAt: string; playerName: string; playerPhone: string | null;
  courtTitle: string; startsAt: string; endsAt: string; slotCount: number;
};

/**
 * Starts from the venue's own courts and slots, then aggregates per booking.
 * The first version aggregated every booking on the platform and filtered by
 * venue afterwards: 52,900 buffers and 42 ms, now 223 buffers and 2.7 ms.
 */
export async function getOwnerBookings(venueId: number, filter: "upcoming" | "past" | "all", page: number, pageSize = 25) {
  const when = filter === "upcoming" ? sql`where agg.starts_at > now()` : filter === "past" ? sql`where agg.starts_at <= now()` : sql``;
  const order = filter === "upcoming" ? sql`agg.starts_at asc, b.id` : sql`agg.starts_at desc, b.id`;
  const rows = await db.execute<OwnerBookingRow>(sql`
    select b.id::int as "id", b.status, b.total_paisa as "totalPaisa", b.created_at::text as "createdAt",
           u.name as "playerName", u.phone as "playerPhone", c.title as "courtTitle",
           agg.starts_at::text as "startsAt", agg.ends_at::text as "endsAt", agg.n as "slotCount"
    from (
      select bs.booking_id, min(s.court_id) as court_id, min(s.starts_at) as starts_at, max(s.ends_at) as ends_at, count(*)::int as n
      from courts vc join slots s on s.court_id = vc.id join booking_slots bs on bs.slot_id = s.id
      where vc.venue_id = ${venueId}
      group by bs.booking_id
    ) agg
    join bookings b on b.id = agg.booking_id
    join users u on u.id = b.player_id
    join courts c on c.id = agg.court_id
    ${when}
    order by ${order}
    limit ${pageSize + 1} offset ${(page - 1) * pageSize}`);
  return { rows: rows.slice(0, pageSize), hasMore: rows.length > pageSize };
}

export async function getCourtImages(courtId: number) {
  const rows = await db.execute<{ id: number; url: string; position: number }>(sql`
    select id::int as "id", url, position from court_images where court_id = ${courtId} order by position`);
  return [...rows];
}
