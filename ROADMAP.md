# Courtly: Build Roadmap

Courtly is a multi-vendor booking marketplace for padel, futsal, cricket and badminton courts.
It is our implementation of the CSC337 AWT Lab Terminal brief (the CampusMart project, mapped to court booking).

We build it in small steps, one at a time. Each step ends with something that can be checked.

## Ground rules for this machine

- Windows 11, 8 GB RAM, little free disk. Keep local installs minimal.
- Use cloud services wherever possible:
  - **Supabase**: Postgres database and Storage for court images (no local Postgres or Docker).
  - **Vercel**: hosting, plus production builds run in the cloud (avoid `next build` locally when possible).
  - **GitHub Actions**: lint, type-check, tests, Playwright E2E and Lighthouse run in CI, not locally.
  - **PageSpeed Insights**: Lighthouse reports against the deployed URL.
- Run `npm run dev` only while actively testing, and stop it afterwards.
- Nothing is run without asking first.

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, TypeScript strict, Turbopack) | Required by the brief |
| Caching | Cache Components (`"use cache"`, `cacheLife`, `cacheTag`, `revalidateTag`) | Next.js 16's way of doing ISR and on-demand revalidation |
| Styling | Tailwind CSS v4 | Already set up; no UI-kit download needed |
| Database | Supabase Postgres | Cloud, free tier, built-in connection pooler (Supavisor) |
| ORM | Drizzle ORM + `postgres` driver | Small install, no binary engine (lighter than Prisma), SQL-like for EXPLAIN work |
| Validation | Zod | Server Action and Route Handler input validation |
| Auth | Own implementation: `bcryptjs` + signed HTTP-only session cookie (`jose`) | Pure JS (no native build), easy to explain in the viva |
| Images | Supabase Storage + `next/image` | Cloud object storage |
| Client data | SWR | Live slot grid polling |
| Tests | Vitest (unit), Playwright (E2E, in CI) | Brief requires 10+ tests and one E2E flow |

## Steps

| # | Step | Brief section | Status |
| --- | --- | --- | --- |
| 1 | Project setup: create-next-app, `@/` alias, `.env.example`, `next.config.ts`, fonts, metadata template, redirects and rewrites | M1.1, M3.5 | Done |
| 2 | Route map with placeholder pages, route groups `(marketing)` `(shop)` `(auth)`, nested layouts, `template.tsx`, `_components` | M1.2â€“M1.4 | Done |
| 3 | Special files (`loading`, `error`, `not-found`, `global-error`) and navigation (active links, debounced search box) | M1.5â€“M1.6 | Done |
| 4 | Supabase project, Drizzle schema and migrations | M2.1 | Done |
| 5 | Seed script: 50 venues, 2,000 courts, 60,000+ slots, 500 users, 5,000 bookings | M2.1 | Done |
| 6 | Data layer and rendering strategies (SSG / ISR / on-demand / SSR / CSR / streaming) with cache tags | M2.2, M2.3, M2.5 | Done |
| 7 | SEO: `generateMetadata`, `sitemap.ts`, `robots.ts`, JSON-LD | M2.4 | Done |
| 8 | Authentication, roles, `proxy.ts` protection, server-side authorisation, safe `next` redirect, login rate limit | M3.1, M3.2 | Done |
| 9 | Server Actions: court CRUD, slot generation, favourites, reviews, booking status | M3.3 | Done |
| 10 | Atomic slot booking and concurrency test script | M3.4 | Done |
| 11 | Court image uploads to Supabase Storage | M3.6 | Done |
| 12 | Route Handlers: courts search, live slots, revalidate, health | Section 6 | Done |
| 13 | Query optimisation: EXPLAIN ANALYZE, indexes, N+1 fix, keyset pagination, pooling | M4.1 | Done (indexes + EXPLAIN evidence) |
| 14 | Deploy to Vercel, structured logging, `/api/health`, slow-query evidence | M4.3, M4.4 | Deployed (courtly-pk.vercel.app, region bom1); logging pending |
| 15 | Front-end performance: Lighthouse, bundle analysis and reduction | M4.2 | |
| 16 | Tests (Vitest + Playwright) and GitHub Actions CI | Section 7 | Unit tests + CI file done; Playwright pending |
| 17 | Report, diagrams, demo video | Section 8 | |

## Mapping from CampusMart

| CampusMart | Courtly |
| --- | --- |
| Buyer | Player |
| Vendor | Venue owner |
| Vendor (store) | Venue |
| Product | Court |
| Stock | Bookable slot (one slot = one unit) |
| Order | Booking |
| Category tree | Location tree (city / area) + sport |
| Wishlist | Favourites |
| `/products`, `/products/[id]` | `/courts`, `/courts/[id]` |
| `/categories/[...path]` | `/explore/[...path]` |
| `/vendors/[slug]` | `/venues/[slug]` |
| `/vendor/*` | `/owner/*` |
| `/shop/:id` redirect | `/court/:id` redirect |
| `/s/:slug` rewrite | `/v/:slug` rewrite |
