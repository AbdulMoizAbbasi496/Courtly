"use server";

import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireSession } from "@/lib/auth";
import { venueChanged } from "@/lib/revalidate";

/** Admin approves, suspends or re-opens a venue. Re-checks the admin role on the server. */
export async function setVenueStatus(venueId: number, status: "approved" | "suspended" | "pending") {
  await requireSession(["admin"], "/admin/venues");
  const [venue] = await db.execute<{ slug: string }>(sql`
    update venues set status = ${status} where id = ${venueId} returning slug`);
  // Venue pages, lists and every court list change when a venue appears or disappears.
  if (venue) venueChanged(venue.slug);
}
