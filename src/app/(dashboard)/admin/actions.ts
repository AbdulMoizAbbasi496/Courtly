"use server";

import { sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { requireSession } from "@/lib/auth";
import { log } from "@/lib/log";
import { courtChanged, venueChanged } from "@/lib/revalidate";

/** Admin approves, suspends or re-opens a venue. Re-checks the admin role on the server. */
export async function setVenueStatus(venueId: number, status: "approved" | "suspended" | "pending") {
  await requireSession(["admin"], "/admin/venues");
  const [venue] = await db.execute<{ slug: string }>(sql`
    update venues set status = ${status} where id = ${venueId} returning slug`);
  // Venue pages, lists and every court list change when a venue appears or disappears.
  if (venue) venueChanged(venue.slug);
}

/** Admin takes a listing off the public site. It becomes a draft: bookings and history stay. */
export async function removeListing(courtId: number) {
  const { userId } = await requireSession(["admin"], "/admin/moderation");
  const [court] = await db.execute<{ slug: string }>(sql`
    update courts c set status = 'draft', updated_at = now() from venues v
    where c.id = ${courtId} and v.id = c.venue_id and c.status = 'published' returning v.slug`);
  if (!court) return;
  log("info", "moderation", { action: "remove_listing", courtId, adminId: userId });
  courtChanged(courtId, court.slug);
  refresh();
}

/** Admin deletes an abusive or fake review; ratings on every list are recalculated. */
export async function removeReview(reviewId: number) {
  const { userId } = await requireSession(["admin"], "/admin/moderation");
  const [review] = await db.execute<{ courtId: number; slug: string }>(sql`
    delete from reviews r using courts c, venues v
    where r.id = ${reviewId} and c.id = r.court_id and v.id = c.venue_id returning c.id::int as "courtId", v.slug`);
  if (!review) return;
  log("info", "moderation", { action: "remove_review", reviewId, adminId: userId });
  courtChanged(review.courtId, review.slug);
  refresh();
}
