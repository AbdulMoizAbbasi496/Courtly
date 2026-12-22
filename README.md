# Courtly

**Live:** https://courtly-pk.vercel.app

Courtly is a multi-vendor booking marketplace for padel, futsal, indoor cricket and badminton courts.
Players find courts by city, area and sport, see live slot availability and book a slot; venue owners
manage courts and bookings; an admin approves venues and moderates reviews.

Built for the CSC337 Advanced Web Technologies lab terminal (the CampusMart brief, mapped to court
booking). See [ROADMAP.md](ROADMAP.md) for the build plan and [docs/](docs/) for report material.


## Tech stack

Next.js 16 (App Router, TypeScript strict, Cache Components) · Tailwind CSS v4 · PostgreSQL on
Supabase · Drizzle ORM · Vercel.

## Setup

Requirements: Node.js 20.12 or newer (developed on Node 24), npm, and a free Supabase project.

```bash
npm install
cp .env.example .env.local      # then fill in the values (see below)
npm run db:migrate              # create tables in Supabase
npm run db:seed                 # load demo data (empties the tables first)
npm run storage:setup           # create the public "court-images" bucket (needs the Supabase API keys)
npm run dev                     # http://localhost:3000
```

### Environment variables

| Variable | Where it comes from | Public? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally, the deployed URL in production | Yes |
| `DATABASE_URL` | Supabase → Connect → Transaction pooler (port 6543) | No |
| `DIRECT_URL` | Supabase → Connect → Session pooler (port 5432) | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API keys → service_role | No |
| `SESSION_SECRET` | Any long random string | No |
| `REVALIDATE_SECRET` | Any long random string | No |

Replace `[YOUR-PASSWORD]` in both database URLs with the database password. Use the pooler URLs, not
"Direct connection" (that one is IPv6-only).

## Demo data

`npm run db:seed` loads (about one minute over the network):

| Table | Rows |
| --- | --- |
| Locations (3 cities, 18 areas) | 21 |
| Sports | 4 |
| Users (1 admin, 50 owners, 449 players) | 500 |
| Venues | 50 |
| Courts | 2,000 |
| Slots (7 days back to 7 days ahead) | ~246,000 |
| Bookings / booking slots | 5,000 / ~5,900 |
| Reviews | ~770 |
| Favourites | ~1,350 |

### Demo accounts

All seeded accounts share the test password `Courtly123!` (override with `SEED_DEMO_PASSWORD`).

| Role | Email |
| --- | --- |
| Admin | `admin@courtly.test` |
| Venue owner | `owner@courtly.test` |
| Player | `player@courtly.test` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server (Turbopack) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc --noEmit` |
| `npm run db:generate` | Generate a SQL migration from `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (uses `DIRECT_URL`) |
| `npm run db:seed` | Empty and re-seed the database |
| `npm run storage:setup` | Create the Supabase Storage bucket for court photos |
| `npm test` | Vitest unit tests |
| `npm run test:concurrency` | 10 parallel bookings on one slot; exactly one must win |
| `npm run db:explain` | EXPLAIN ANALYZE of the heaviest queries |
| `npm run db:evidence` | N+1 query counts, OFFSET vs keyset, slowest statements |
| `npm run db:extend-slots` | Adds bookable slots for the next 14 days (inserts only) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run analyze` | Client bundle analysis |

## Tests

- `npm test`: 17 Vitest unit tests (money and dates, filter validation, sessions, redirect guard, rate limit).
- `npm run build && npm run test:e2e`: 3 Playwright tests (register, browse, reserve, view, cancel; private bookings; cursor paging).
  Uses the installed Edge browser and removes its own test user.
- `npm run test:concurrency`: booking race test against the real database.
- GitHub Actions (`.github/workflows/ci.yml`): typecheck, lint, tests and build on every push.
  Add `DATABASE_URL`, `DIRECT_URL` and `SESSION_SECRET` as repository secrets.
