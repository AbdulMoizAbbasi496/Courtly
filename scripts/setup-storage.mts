/**
 * One-time setup: creates the public "court-images" bucket in Supabase Storage.
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 * (a new "sb_secret_..." secret key or a legacy service_role key both work).
 * Run: node scripts/setup-storage.mts
 */
try { process.loadEnvFile(".env.local"); } catch { /* env from shell */ }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const res = await fetch(`${url}/storage/v1/bucket`, {
  method: "POST",
  headers: { apikey: key, ...(key.startsWith("eyJ") && { Authorization: `Bearer ${key}` }), "Content-Type": "application/json" },
  body: JSON.stringify({
    id: "court-images", name: "court-images", public: true,
    file_size_limit: 2 * 1024 * 1024, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
  }),
});
const text = await res.text();
if (res.ok) console.log("Created public bucket court-images.");
else if (text.includes("already exists") || res.status === 409) console.log("Bucket court-images already exists.");
else { console.error(`Failed (${res.status}): ${text.slice(0, 200)}`); process.exit(1); }
