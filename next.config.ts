import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components: data is dynamic by default; we opt in to caching with
  // "use cache" + cacheLife/cacheTag. This is how ISR and on-demand
  // revalidation are expressed in Next.js 16.
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,

  experimental: {
    // Court photos are up to 2 MB; the multipart body adds a little overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    // Court photos are uploaded to Supabase Storage (public bucket).
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

  // M3.5: redirects change the URL in the browser (the old URL is retired).
  async redirects() {
    return [
      // Old singular product URL -> canonical court page. Permanent (308) so
      // search engines move their index to the new URL.
      { source: "/court/:id", destination: "/courts/:id", permanent: true },
      // Old help centre paths. Temporary (307) while old links still circulate.
      { source: "/old-help/:path*", destination: "/help/:path*", permanent: false },
      // /owner has no page of its own. Done here rather than with redirect()
      // in a page, so it happens before rendering and needs no page file.
      { source: "/owner", destination: "/owner/dashboard", permanent: false },
    ];
  },

  // M3.5: a rewrite keeps the short URL in the address bar but serves the
  // venue storefront, so short links can be shared on WhatsApp / posters.
  async rewrites() {
    return [{ source: "/v/:slug", destination: "/venues/:slug" }];
  },
};

export default nextConfig;
