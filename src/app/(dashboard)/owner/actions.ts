"use server";

import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { requireSession } from "@/lib/auth";
import { getOwnerCourt, getOwnerVenue } from "@/lib/data/owner";
import { courtChanged, venueChanged } from "@/lib/revalidate";
import { deleteObjectByUrl, MAX_IMAGE_BYTES, MAX_IMAGES_PER_COURT, sniffImageType, storageConfigured, uploadObject } from "@/lib/storage";

/**
 * Owner Server Actions. Every action:
 * 1. re-checks the session and role on the server (never trusts the client),
 * 2. validates input with zod,
 * 3. scopes writes to the owner's own venue in SQL,
 * 4. invalidates the affected cache tags.
 */
export type FormState =
  | { ok?: string; error?: string; fieldErrors?: Record<string, string[] | undefined>; values?: Record<string, string> }
  | undefined;

/** What the owner typed, so a form can be refilled after a validation error (React resets forms after an action). */
function typed(formData: FormData): Record<string, string> {
  return Object.fromEntries([...formData].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")) as [string, string][]);
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);
const hour = z.coerce.number().int();

const venueSchema = z
  .object({
    name: z.string().trim().min(3, "Name is too short").max(80),
    locationId: z.coerce.number().int().positive("Choose an area"),
    address: z.string().trim().min(5, "Enter the address").max(200),
    phone: z.string().trim().max(20).optional(),
    description: z.string().trim().max(1000).optional(),
    opensAt: hour.min(0).max(23),
    closesAt: hour.min(1).max(24),
  })
  .refine((v) => v.closesAt > v.opensAt, { path: ["closesAt"], message: "Closing must be after opening" });

export async function createVenue(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireSession(["owner"], "/owner/dashboard");
  if (await getOwnerVenue(session.userId)) return { error: "You already have a venue" };
  const parsed = venueSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: typed(formData) };
  const v = parsed.data;

  const [area] = await db.execute<{ slug: string }>(sql`select slug from locations where id = ${v.locationId} and depth = 1`);
  if (!area) return { fieldErrors: { locationId: ["Choose an area"] }, values: typed(formData) };
  const base = slugify(`${v.name} ${area.slug}`);
  // Slug must be unique; add a short suffix on collision.
  const [row] = await db.execute<{ slug: string }>(sql`
    insert into venues (owner_id, location_id, slug, name, description, address, phone, opens_at, closes_at, status)
    values (${session.userId}, ${v.locationId},
            case when exists (select 1 from venues where slug = ${base}) then ${base} || '-' || substr(md5(random()::text), 1, 5) else ${base} end,
            ${v.name}, ${v.description ?? ""}, ${v.address}, ${v.phone || null}, ${v.opensAt}, ${v.closesAt}, 'pending')
    returning slug`);
  venueChanged(row.slug);
  redirect("/owner/dashboard");
}

const courtSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(3, "Title is too short").max(80),
  sportId: z.coerce.number().int().positive("Choose a sport"),
  description: z.string().trim().max(2000).optional(),
  price: z.coerce.number({ message: "Enter a price" }).int("Whole rupees only").min(100, "At least Rs 100").max(100_000),
  surface: z.string().trim().max(40).optional(),
  indoor: z.literal("on").optional(),
  slotMinutes: z.coerce.number().pipe(z.union([z.literal(30), z.literal(60), z.literal(90), z.literal(120)])),
  publish: z.literal("on").optional(),
});

export async function saveCourt(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireSession(["owner"], "/owner/courts");
  const venue = await getOwnerVenue(session.userId);
  if (!venue) return { error: "Create your venue first" };
  const parsed = courtSchema.safeParse(Object.fromEntries([...formData].filter(([, v]) => v !== "")));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: typed(formData) };
  const c = parsed.data;
  const status = c.publish ? "published" : "draft";

  let courtId: number;
  if (c.id) {
    const existing = await getOwnerCourt(c.id, session.userId);
    if (!existing) return { error: "Court not found" };
    await db.execute(sql`
      update courts set title = ${c.title}, sport_id = ${c.sportId}, description = ${c.description ?? ""},
        base_price_paisa = ${c.price * 100}, surface = ${c.surface || null}, indoor = ${c.indoor === "on"},
        slot_minutes = ${c.slotMinutes}, status = ${status}, updated_at = now()
      where id = ${c.id} and venue_id = ${venue.id}`);
    courtId = c.id;
  } else {
    const [row] = await db.execute<{ id: number }>(sql`
      insert into courts (venue_id, sport_id, location_id, title, description, base_price_paisa, surface, indoor, slot_minutes, status)
      select ${venue.id}, ${c.sportId}, v.location_id, ${c.title}, ${c.description ?? ""}, ${c.price * 100},
             ${c.surface || null}, ${c.indoor === "on"}, ${c.slotMinutes}, ${status}
      from venues v where v.id = ${venue.id}
      returning id::int as "id"`);
    courtId = row.id;
  }
  courtChanged(courtId, venue.slug);
  if (!c.id) redirect(`/owner/courts/${courtId}/edit?created=1`);
  return { ok: "Saved", values: typed(formData) };
}

export async function setCourtStatus(courtId: number, status: "draft" | "published") {
  const session = await requireSession(["owner"], "/owner/courts");
  const court = await getOwnerCourt(courtId, session.userId);
  if (!court) return;
  await db.execute(sql`update courts set status = ${status}, updated_at = now() where id = ${court.id}`);
  courtChanged(court.id, court.venueSlug);
}

export async function deleteCourt(courtId: number): Promise<FormState> {
  const session = await requireSession(["owner"], "/owner/courts");
  const court = await getOwnerCourt(courtId, session.userId);
  if (!court) return { error: "Court not found" };
  const [{ n }] = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from booking_slots bs join slots s on s.id = bs.slot_id where s.court_id = ${court.id}`);
  if (n > 0) return { error: "This court has bookings. Unpublish it instead of deleting." };
  await db.execute(sql`delete from courts where id = ${court.id}`);
  courtChanged(court.id, court.venueSlug);
  redirect("/owner/courts");
}

/**
 * Generates bookable slots ("stock") for the next N days from the venue's
 * opening hours, in Karachi time. Peak (after 7 pm, weekends) is +20%.
 * Existing slots are kept (ON CONFLICT DO NOTHING on court_id + starts_at).
 */
export async function generateSlots(courtId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireSession(["owner"], "/owner/courts");
  const court = await getOwnerCourt(courtId, session.userId);
  if (!court) return { error: "Court not found" };
  const days = z.coerce.number().int().min(1).max(30).safeParse(formData.get("days"));
  if (!days.success) return { error: "Choose 1 to 30 days" };

  const result = await db.execute(sql`
    insert into slots (court_id, starts_at, ends_at, price_paisa, status)
    select c.id, t.local at time zone 'Asia/Karachi',
           (t.local + make_interval(mins => c.slot_minutes)) at time zone 'Asia/Karachi',
           case when extract(isodow from t.local) >= 6 or extract(hour from t.local) >= 19
                then (round(c.base_price_paisa * 1.2 / 10000.0) * 10000)::int else c.base_price_paisa end,
           'available'
    from courts c
    join venues v on v.id = c.venue_id
    cross join generate_series(0, ${days.data - 1}) as d(n)
    cross join lateral (select ((now() at time zone 'Asia/Karachi')::date + d.n)::timestamp as day) dd
    cross join lateral generate_series(
      dd.day + make_interval(hours => case when extract(isodow from dd.day) >= 6 then least(9, v.opens_at) else v.opens_at end),
      dd.day + make_interval(hours => v.closes_at) - make_interval(mins => c.slot_minutes),
      make_interval(mins => c.slot_minutes)) as t(local)
    where c.id = ${court.id} and t.local at time zone 'Asia/Karachi' > now()
    on conflict (court_id, starts_at) do nothing`);
  courtChanged(court.id, court.venueSlug);
  return { ok: `${result.count ?? 0} new slots added` };
}

const BOOKING_TRANSITIONS: Record<string, string[]> = {
  reserved: ["confirmed", "cancelled"],
  confirmed: ["played", "no_show", "cancelled"],
};

/** Owner moves a booking through its life cycle; cancelling frees the slots. */
export async function updateBookingStatus(bookingId: number, next: "confirmed" | "played" | "no_show" | "cancelled") {
  const session = await requireSession(["owner"], "/owner/bookings");
  const venue = await getOwnerVenue(session.userId);
  if (!venue) return;
  await db.transaction(async (tx) => {
    const [booking] = await tx.execute<{ status: string }>(sql`
      select b.status from bookings b
      where b.id = ${bookingId} and exists (
        select 1 from booking_slots bs join slots s on s.id = bs.slot_id join courts c on c.id = s.court_id
        where bs.booking_id = b.id and c.venue_id = ${venue.id})
      for update`);
    if (!booking || !BOOKING_TRANSITIONS[booking.status]?.includes(next)) return;
    await tx.execute(sql`update bookings set status = ${next} where id = ${bookingId}`);
    if (next === "cancelled") {
      await tx.execute(sql`
        with released as (
          update booking_slots set released_at = now() where booking_id = ${bookingId} and released_at is null returning slot_id)
        update slots set status = 'available' where id in (select slot_id from released) and starts_at > now()`);
    }
  });
  // Owner pages are request-time (not cached): re-render the current page.
  // Availability is read live by the slot API, so no tags to invalidate.
  refresh();
}

/**
 * Uploads one court photo (M3.6): JPEG/PNG/WebP, at most 2 MB, at most 5 per
 * court. The type is checked from the file's bytes, the court's ownership in
 * SQL, and the next free position is taken inside the insert.
 */
export async function uploadCourtImage(courtId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireSession(["owner"], "/owner/courts");
  const court = await getOwnerCourt(courtId, session.userId);
  if (!court) return { error: "Court not found" };
  if (!storageConfigured()) return { error: "Image storage is not configured yet." };

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image" };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Images must be 2 MB or smaller" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) return { error: "Only JPEG, PNG or WebP images are allowed" };

  const [{ n }] = await db.execute<{ n: number }>(sql`select count(*)::int as n from court_images where court_id = ${court.id}`);
  if (n >= MAX_IMAGES_PER_COURT) return { error: `A court can have at most ${MAX_IMAGES_PER_COURT} photos` };

  const url = await uploadObject(`courts/${court.id}/${randomUUID()}.${type}`, bytes, type);
  try {
    await db.execute(sql`
      insert into court_images (court_id, url, position)
      select ${court.id}, ${url}, p from generate_series(0, ${MAX_IMAGES_PER_COURT - 1}) p
      where p not in (select position from court_images where court_id = ${court.id})
      order by p limit 1`);
  } catch (err) {
    await deleteObjectByUrl(url); // do not leave an orphan file behind
    throw err;
  }
  courtChanged(court.id, court.venueSlug);
  return { ok: "Photo added" };
}

export async function deleteCourtImage(courtId: number, imageId: number) {
  const session = await requireSession(["owner"], "/owner/courts");
  const court = await getOwnerCourt(courtId, session.userId);
  if (!court) return;
  const [img] = await db.execute<{ url: string }>(sql`
    delete from court_images where id = ${imageId} and court_id = ${court.id} returning url`);
  if (img) await deleteObjectByUrl(img.url);
  courtChanged(court.id, court.venueSlug);
}
