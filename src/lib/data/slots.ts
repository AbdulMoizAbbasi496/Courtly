/**
 * Live slot availability. Deliberately NOT cached: availability changes with
 * every booking, so it is read at request time (by the slots Route Handler
 * that the court page polls from the browser).
 */
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { addDays, karachiDayRange, todayInKarachi } from "@/lib/format";

/** How far ahead players can book. */
export const BOOKING_WINDOW_DAYS = 7;

export type SlotState = "available" | "booked" | "blocked" | "past";
export type LiveSlot = { id: number; startsAt: string; endsAt: string; pricePaisa: number; state: SlotState };

/** Bookable dates: today plus the next BOOKING_WINDOW_DAYS - 1 days (Karachi). */
export function bookableDates(now = new Date()): string[] {
  const today = todayInKarachi(now);
  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, i) => addDays(today, i));
}

export async function getCourtSlots(courtId: number, date: string): Promise<LiveSlot[]> {
  const { start, end } = karachiDayRange(date);
  const rows = await db.execute<{ id: number; startsAt: string; endsAt: string; pricePaisa: number; status: string; past: boolean }>(sql`
    select s.id::int as "id", s.starts_at as "startsAt", s.ends_at as "endsAt",
           s.price_paisa as "pricePaisa", s.status, s.starts_at <= now() as past
    from slots s
    join courts c on c.id = s.court_id and c.status = 'published'
    join venues v on v.id = c.venue_id and v.status = 'approved'
    where s.court_id = ${courtId} and s.starts_at >= ${start.toISOString()} and s.starts_at < ${end.toISOString()}
    order by s.starts_at`);
  return rows.map((r) => ({
    id: r.id,
    startsAt: new Date(r.startsAt).toISOString(),
    endsAt: new Date(r.endsAt).toISOString(),
    pricePaisa: r.pricePaisa,
    state: r.past ? "past" : (r.status as SlotState),
  }));
}
