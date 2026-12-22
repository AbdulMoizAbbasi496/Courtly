import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { withLogging } from "@/lib/log";

/**
 * POST /api/revalidate   { "tag": "court:42" }
 * Header: Authorization: Bearer <REVALIDATE_SECRET>
 *
 * On-demand revalidation for admins and scripts (e.g. after a bulk import).
 * Owner and admin edits inside the app call revalidateTag/updateTag directly
 * from their Server Actions (Step 9); this endpoint is the external hook.
 * Uses the "max" profile: visitors get the stale page instantly while the
 * fresh one is rendered in the background.
 */
const TAG = /^(courts|venues|home|sports|locations|court:\d{1,16}|venue:[a-z0-9-]{1,80})$/;

function authorised(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

export const POST = withLogging("/api/revalidate", async (request: NextRequest) => {
  if (!authorised(request)) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }
  const body: unknown = await request.json().catch(() => null);
  const tag = typeof body === "object" && body && "tag" in body ? String(body.tag) : "";
  if (!TAG.test(tag)) {
    return Response.json({ error: "Unknown tag" }, { status: 400 });
  }
  revalidateTag(tag, "max");
  return Response.json({ revalidated: tag, at: new Date().toISOString() });
});
