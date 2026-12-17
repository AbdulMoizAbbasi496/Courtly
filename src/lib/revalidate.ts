import "server-only";
import { revalidateTag, updateTag } from "next/cache";

/**
 * Cache invalidation after a court changes. Called only from Server Actions.
 * - updateTag on the court itself: the editor sees the change immediately
 *   (read-your-writes).
 * - revalidateTag(..., "max") on lists: visitors get the stale list once
 *   while the fresh one renders in the background.
 */
export function courtChanged(courtId: number, venueSlug?: string) {
  updateTag(`court:${courtId}`);
  revalidateTag("courts", "max");
  revalidateTag("home", "max");
  if (venueSlug) revalidateTag(`venue:${venueSlug}`, "max");
}

export function venueChanged(venueSlug: string) {
  updateTag(`venue:${venueSlug}`);
  revalidateTag("venues", "max");
  revalidateTag("courts", "max");
  revalidateTag("home", "max");
}
