"use server";

import { sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { requireSession } from "@/lib/auth";
import { MAX_SLOTS_PER_BOOKING, PLAYER_CANCEL_HOURS } from "@/lib/booking-rules";
import { BOOKING_WINDOW_DAYS } from "@/lib/data/slots";
import { log } from "@/lib/log";
import { courtChanged } from "@/lib/revalidate";

export type ActionState = { ok?: string; error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;


/**
 * Books one or more slots on one court, atomically (M3.4).
 *
 * Inside one transaction:
 * 1. SELECT ... FOR UPDATE locks the requested slot rows, in id order so two
 *    bookings can never deadlock. A second transaction for the same slot
 *    waits here until the first commits, then sees status = 'booked'.
 * 2. Every rule is re-checked on the locked rows (same court, published
 *    court, approved venue, available, in the future, within the window).
 * 3. booking + booking_slots are inserted and the slots marked booked.
 * The partial unique index booking_slots(slot_id) WHERE released_at IS NULL
 * is a second guarantee: even a bug in step 2 cannot double-book a slot.
 */
export async function createBooking(courtId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession(undefined, `/courts/${courtId}`);
  if (session.role !== "player") return { error: "Only player accounts can book courts." };

  const ids = z
    .array(z.coerce.number().int().positive())
    .min(1, "Pick at least one slot")
    .max(MAX_SLOTS_PER_BOOKING, `At most ${MAX_SLOTS_PER_BOOKING} slots per booking`)
    .safeParse(formData.getAll("slotId"));
  if (!ids.success) return { error: ids.error.issues[0].message };
  const slotIds = [...new Set(ids.data)].sort((a, b) => a - b);

  let bookingId: number;
  const started = performance.now();
  const done = (result: string) => log("info", "booking", { result, courtId, slots: slotIds.length, durationMs: Math.round(performance.now() - started) });
  try {
    bookingId = await db.transaction(async (tx) => {
      const locked = await tx.execute<{ id: number; courtId: number; pricePaisa: number; status: string; future: boolean; inWindow: boolean; bookable: boolean }>(sql`
        select s.id::int as "id", s.court_id::int as "courtId", s.price_paisa as "pricePaisa", s.status,
               s.starts_at > now() as future,
               s.starts_at < now() + make_interval(days => ${BOOKING_WINDOW_DAYS + 1}) as "inWindow",
               (c.status = 'published' and v.status = 'approved') as bookable
        from slots s join courts c on c.id = s.court_id join venues v on v.id = c.venue_id
        -- slotIds are validated positive integers (zod), so the raw list is safe
        where s.id in ${sql.raw(`(${slotIds.join(",")})`)}
        order by s.id
        for update of s`);
      if (locked.length !== slotIds.length || locked.some((s) => s.courtId !== courtId)) throw new BookingError("Some slots no longer exist.");
      if (locked.some((s) => !s.bookable)) throw new BookingError("This court is not taking bookings.");
      if (locked.some((s) => !s.future)) throw new BookingError("One of these slots has already started.");
      if (locked.some((s) => !s.inWindow)) throw new BookingError("You can only book up to a week ahead.");
      if (locked.some((s) => s.status !== "available")) throw new BookingError("Sorry, one of these slots was just booked by someone else.");

      const total = locked.reduce((sum, s) => sum + s.pricePaisa, 0);
      const [booking] = await tx.execute<{ id: number }>(sql`
        insert into bookings (player_id, status, total_paisa) values (${session.userId}, 'reserved', ${total}) returning id::int as "id"`);
      for (const s of locked) {
        await tx.execute(sql`insert into booking_slots (booking_id, slot_id, unit_price_paisa) values (${booking.id}, ${s.id}, ${s.pricePaisa})`);
      }
      await tx.execute(sql`update slots set status = 'booked' where id in ${sql.raw(`(${slotIds.join(",")})`)}`);
      return booking.id;
    });
  } catch (err) {
    if (err instanceof BookingError) {
      done("rejected");
      return { error: err.message };
    }
    if (isUniqueViolation(err)) return { error: "Sorry, one of these slots was just booked by someone else." };
    throw err;
  }
  done("booked");
  redirect(`/account/bookings/${bookingId}?new=1`);
}

class BookingError extends Error {}

function isUniqueViolation(err: unknown) {
  const code = (e: unknown) => (typeof e === "object" && e && "code" in e ? (e as { code: unknown }).code : undefined);
  return code(err) === "23505" || code((err as { cause?: unknown })?.cause) === "23505";
}

/** Player cancels their own booking up to 2 hours before it starts. */
export async function cancelBooking(bookingId: number): Promise<ActionState> {
  const session = await requireSession(undefined, `/account/bookings/${bookingId}`);
  const result = await db.transaction(async (tx) => {
    const [b] = await tx.execute<{ status: string; tooLate: boolean }>(sql`
      select b.status,
             (select min(s.starts_at) from booking_slots bs join slots s on s.id = bs.slot_id where bs.booking_id = b.id)
               < now() + make_interval(hours => ${PLAYER_CANCEL_HOURS}) as "tooLate"
      from bookings b where b.id = ${bookingId} and b.player_id = ${session.userId} for update`);
    if (!b) return "Booking not found.";
    if (!["reserved", "confirmed"].includes(b.status)) return "This booking can no longer be cancelled.";
    if (b.tooLate) return `Bookings can be cancelled up to ${PLAYER_CANCEL_HOURS} hours before the start.`;
    await tx.execute(sql`update bookings set status = 'cancelled' where id = ${bookingId}`);
    await tx.execute(sql`
      with released as (
        update booking_slots set released_at = now() where booking_id = ${bookingId} and released_at is null returning slot_id)
      update slots set status = 'available' where id in (select slot_id from released)`);
    return null;
  });
  if (result) return { error: result };
  refresh();
  return { ok: "Booking cancelled. The slot is open for others again." };
}

export async function toggleFavourite(courtId: number) {
  const session = await requireSession(undefined, `/courts/${courtId}`);
  const deleted = await db.execute(sql`delete from favourites where user_id = ${session.userId} and court_id = ${courtId}`);
  if (deleted.count === 0) {
    await db.execute(sql`
      insert into favourites (user_id, court_id) select ${session.userId}, id from courts where id = ${courtId} and status = 'published'
      on conflict do nothing`);
  }
  refresh();
}

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  body: z.string().trim().min(3, "Write a few words").max(1000),
});

/** One review per player per court, only after a played booking there. */
export async function submitReview(courtId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession(undefined, `/courts/${courtId}`);
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const [row] = await db.execute<{ slug: string }>(sql`
    insert into reviews (court_id, user_id, rating, body)
    select ${courtId}, ${session.userId}, ${parsed.data.rating}, ${parsed.data.body}
    where exists (select 1 from bookings b join booking_slots bs on bs.booking_id = b.id join slots s on s.id = bs.slot_id
                  where b.player_id = ${session.userId} and b.status = 'played' and s.court_id = ${courtId})
    on conflict (court_id, user_id) do update set rating = excluded.rating, body = excluded.body, created_at = now()
    returning (select v.slug from courts c join venues v on v.id = c.venue_id where c.id = ${courtId}) as slug`);
  if (!row) return { error: "You can review a court after you have played there." };
  courtChanged(courtId, row.slug);
  return { ok: "Thanks! Your review is published." };
}
