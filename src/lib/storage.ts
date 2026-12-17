/**
 * Supabase Storage via its REST API (no SDK, keeps the bundle and disk small).
 * Server-only: uses the service-role key, which must never reach the browser.
 * Bucket "court-images" is public-read; only this server can write to it.
 */
import "server-only";

export const BUCKET = "court-images";
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGES_PER_COURT = 5;

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

export const storageConfigured = () => config() !== null;

/**
 * Auth headers for Supabase. New secret keys (sb_secret_...) go in the
 * "apikey" header only; legacy service_role keys are JWTs and also go in
 * Authorization: Bearer.
 */
function authHeaders(key: string): Record<string, string> {
  return key.startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

/** Detects the real image type from the first bytes (never trust the file name or MIME header). */
export function sniffImageType(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

const CONTENT_TYPE = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/** Uploads bytes and returns the public URL. */
export async function uploadObject(path: string, bytes: Uint8Array, type: keyof typeof CONTENT_TYPE): Promise<string> {
  const c = config();
  if (!c) throw new Error("Storage is not configured");
  const res = await fetch(`${c.url}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...authHeaders(c.key), "Content-Type": CONTENT_TYPE[type], "Cache-Control": "31536000", "x-upsert": "false" },
    body: Buffer.from(bytes),
  });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
  return `${c.url}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Deletes an object given its public URL (ignores URLs from elsewhere). */
export async function deleteObjectByUrl(publicUrl: string) {
  const c = config();
  const prefix = c && `${c.url}/storage/v1/object/public/${BUCKET}/`;
  if (!c || !prefix || !publicUrl.startsWith(prefix)) return;
  await fetch(`${c.url}/storage/v1/object/${BUCKET}`, {
    method: "DELETE",
    headers: { ...authHeaders(c.key), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [publicUrl.slice(prefix.length)] }),
  });
}
