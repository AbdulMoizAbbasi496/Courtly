// Public base URL for canonical links, sitemap and Open Graph tags.
// Order: explicit NEXT_PUBLIC_SITE_URL, then the production domain Vercel provides, then localhost.
const vercelProduction = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelProduction ? `https://${vercelProduction}` : "http://localhost:3000")
).replace(/\/$/, "");

export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;
