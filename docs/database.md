# Database design (for the report)

PostgreSQL on Supabase, accessed with Drizzle ORM. Source of truth: `src/db/schema.ts`.
Generated SQL migrations live in `drizzle/` and are committed.

## ER diagram

```mermaid
erDiagram
    users ||--o{ venues : owns
    users ||--o{ bookings : makes
    users ||--o{ reviews : writes
    users ||--o{ favourites : saves
    locations ||--o{ locations : "parent of"
    locations ||--o{ venues : "located in"
    locations ||--o{ courts : "located in"
    sports ||--o{ courts : "played on"
    venues ||--o{ courts : has
    courts ||--o{ court_images : "shown by"
    courts ||--o{ slots : "offers"
    courts ||--o{ reviews : receives
    courts ||--o{ favourites : "saved as"
    bookings ||--|{ booking_slots : contains
    slots ||--o{ booking_slots : "booked in"

    users { bigint id PK; text email UK; text password_hash; text name; user_role role }
    locations { bigint id PK; bigint parent_id FK; text slug; text path UK; smallint depth }
    sports { bigint id PK; text slug UK; text name }
    venues { bigint id PK; bigint owner_id FK; bigint location_id FK; text slug UK; venue_status status }
    courts { bigint id PK; bigint venue_id FK; bigint sport_id FK; bigint location_id FK; int base_price_paisa; court_status status }
    court_images { bigint id PK; bigint court_id FK; text url; smallint position }
    slots { bigint id PK; bigint court_id FK; timestamptz starts_at; timestamptz ends_at; int price_paisa; slot_status status }
    bookings { bigint id PK; bigint player_id FK; booking_status status; int total_paisa }
    booking_slots { bigint id PK; bigint booking_id FK; bigint slot_id FK; int unit_price_paisa; timestamptz released_at }
    reviews { bigint id PK; bigint court_id FK; bigint user_id FK; smallint rating }
    favourites { bigint user_id PK; bigint court_id PK }
```

## Changes from the brief's suggested model (and why)

| Brief | Courtly | Reason |
| --- | --- | --- |
| `vendors` | `venues` (+ `location_id`, `address`, opening hours) | A venue is a physical place; opening hours drive slot generation |
| `categories` (one tree) | `locations` (city / area tree) + `sports` | Courts are browsed by place and by sport independently; `/explore/lahore/dha/padel` combines both |
| `products.stock` | new `slots` table | A court is not sold out as a whole; each hour is a separate unit that can sell out |
| `orders` / `order_items` | `bookings` / `booking_slots` | One booking can cover consecutive slots (e.g. 2 hours) |
| — | `booking_slots.released_at` | Cancelled bookings keep their history while freeing the slot |
| — | `courts.location_id` (copied from the venue) | Lets the catalogue filter by location without a join; justified by Step 13 query plans |

## Integrity rules enforced by the database

- Money is integer paisa with `CHECK (... > 0)`.
- `users.email` is unique and must be lower-case (`CHECK email = lower(email)`).
- `slots`: `UNIQUE (court_id, starts_at)` and `CHECK (ends_at > starts_at)`.
- `court_images.position` between 0 and 4: at most five images per court (M3.6).
- `reviews.rating` between 1 and 5; one review per user per court.
- **Double booking** is blocked twice: the conditional `UPDATE slots ... WHERE status = 'available'`
  (Step 10), and a partial unique index `booking_slots (slot_id) WHERE released_at IS NULL`.

## Indexes created now (foreign keys and uniqueness)

Postgres does not index foreign keys automatically. Each one below is justified by a real query
or by cascade deletes, which must find child rows quickly.

| Index | Columns | Justification |
| --- | --- | --- |
| `users_email_unique` | `email` (unique) | Login looks a user up by email |
| `locations_path_unique` | `path` (unique) | `/explore/lahore/dha` resolves a path to a location |
| `locations_parent_slug_unique` | `parent_id, slug` | No duplicate area names under one city; lists a city's areas |
| `venues_owner_id_idx` | `owner_id` | Owner dashboard loads "my venues" |
| `venues_slug_unique` | `slug` (unique) | `/venues/[slug]` and `/v/[slug]` |
| `courts_venue_id_idx` | `venue_id` | Venue storefront lists its courts; cascade on venue delete |
| `court_images_court_position_unique` | `court_id, position` | Ordered gallery per court; doubles as the FK index |
| `slots_court_starts_unique` | `court_id, starts_at` | Live slot grid: slots of one court in a date range; doubles as the FK index |
| `bookings_player_created_idx` | `player_id, created_at DESC` | "My bookings, newest first" without a sort step |
| `booking_slots_booking_id_idx` | `booking_id` | Load the slots of a booking |
| `booking_slots_active_slot_unique` | `slot_id` WHERE `released_at IS NULL` | Partial unique index: one active booking per slot |
| `reviews_court_user_unique` | `court_id, user_id` | One review per player per court; lists a court's reviews |
| `reviews_user_id_idx` | `user_id` | Cascade when a user is deleted |
| `favourites_user_id_court_id_pk` | `user_id, court_id` | "My favourites" |
| `favourites_court_id_idx` | `court_id` | Cascade when a court is deleted |

Catalogue indexes (sport, location, price, published status, full-text search) are deliberately
**not** created yet. Step 13 measures the slow queries with `EXPLAIN ANALYZE` on the seeded data
first, then adds composite, partial and expression indexes with before/after evidence (M4.1).

## Connections

| Variable | Supabase connection | Port | Used by |
| --- | --- | --- | --- |
| `DATABASE_URL` | Pooler, transaction mode (Supavisor) | 6543 | The running app (serverless functions) |
| `DIRECT_URL` | Pooler, session mode | 5432 | `drizzle-kit` migrations and the seed script |

The app's client sets `prepare: false` because transaction-mode pooling cannot keep prepared
statements between transactions.

## Row Level Security (Supabase REST API)

Supabase publishes every `public` table through its REST API, which can be called with the
project's public `anon` key. Courtly never uses that API; the Next.js server connects to Postgres
directly as the table owner. Migration `0001_enable_rls.sql` enables RLS on every table with
**no policies**, which denies all REST API access while the app (owner role, bypasses RLS) keeps
working. Without it, anyone holding the anon key could read `users.password_hash`.

## Migrations

| File | Contents |
| --- | --- |
| `drizzle/0000_init_schema.sql` | Generated by `npm run db:generate` from `src/db/schema.ts` |
| `drizzle/0001_enable_rls.sql` | Hand-written (`drizzle-kit generate --custom`): enables RLS |

Apply them with `npm run db:migrate` (uses `DIRECT_URL`).

## Step 13: catalogue indexes (migration `0002_catalogue_indexes`)

Measured with `node scripts/explain.mts` (median of 3 `EXPLAIN ANALYZE` runs on the seeded
Supabase database; full plans in `docs/explain-before.txt` and `docs/explain-after.txt`).

| Query | Before | After | Index used |
| --- | --- | --- | --- |
| Catalogue: padel in one area, cheapest first | 0.40 ms | 0.11 ms | `courts_published_sport_location_idx` (partial) |
| Catalogue: newest published courts | 0.65 ms (seq scan + sort) | 0.04 ms (index-only scan) | `courts_published_created_idx` |
| Slot grid: one court, one day | 0.04 ms | 0.04 ms | existing `slots_court_starts_unique` |
| Admin report: bookings by sport, 30 days | 26.5 ms | 26.4 ms | none: it reads most of the table, so a seq scan is correct |
| Owner: bookings of one venue | 2.5 ms | 2.5 ms | existing FK indexes |

Findings:

- Partial indexes (`WHERE status = 'published'`) match the catalogue's fixed filter and skip drafts.
- **The sort direction must match.** The first "newest" run did not use the index because the
  query said `created_at DESC` (nulls first) while the index is `DESC NULLS LAST`. After the
  query changed to `DESC NULLS LAST` the planner switched to an index-only scan (16× faster).
- Indexes that do not help are listed honestly: the 30-day report scans most bookings either
  way. At larger scale it would move to a pre-aggregated daily table.
