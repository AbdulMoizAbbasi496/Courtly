# Engineering decisions (for the report)

## Next.js 16 Cache Components

The project uses Next.js 16.5 with `cacheComponents: true` (the create-next-app default).
Data is dynamic unless we opt in with `"use cache"`, `cacheLife` and `cacheTag`, and
request-time values (`params`, `searchParams`, `cookies()`, `usePathname()`, `useSearchParams()`)
must be read inside `<Suspense>`. The page shell is prerendered; the rest streams in.

Consequences we designed around:

- Pages pass the `params` / `searchParams` promise into a child component inside `<Suspense>`
  instead of awaiting it in the page itself.
- `NavLink` (active-link highlighting) wraps its `usePathname()` call in `<Suspense>`, with a
  plain link as the fallback, so the header stays in the static shell.
- The header search box (`useSearchParams()`) is inside `<Suspense>`, with a plain GET form as
  the fallback. That fallback also makes search work without JavaScript.
- A redirect from a page with no content of its own (`/owner` to `/owner/dashboard`) lives in
  `next.config.ts`, not in a page with `redirect()`, so it happens before rendering.

## 404 status codes with streaming

With Cache Components the response starts with the prerendered shell, which fixes the HTTP
status at `200`. A `notFound()` that runs later, inside `<Suspense>` at request time, still
shows the `not-found.tsx` UI and Next.js adds `<meta name="robots" content="noindex">`, but the
status stays `200` (a "soft 404"). This is documented Next.js behaviour
(`node_modules/next/dist/docs/app/api-reference/file-conventions/loading.md`, "Status codes").

- Search engines do not index these pages because of the `noindex` tag.
- The visitor sees the correct not-found page, and a booking that belongs to someone else
  looks exactly like one that does not exist (brief scenario 4), so nothing leaks.
- Where a real `404` status matters, the check must run before streaming starts. Step 8 adds
  such checks in `proxy.ts` (for example malformed ids), and pages pre-built at build time
  return a real `404` for paths that call `notFound()` during prerendering.

## Error boundaries

Next.js 16 passes `error` (typed `unknown`) and `retry()` to `error.tsx`. `retry()` re-fetches
and re-renders the segment, so the "Try again" button recovers from temporary failures such
as a database timeout. Each area has its own `error.tsx` below its layout, so the header or
sidebar stays visible when a page fails. `global-error.tsx` covers the root layout.

## Rendering strategy per route (M2.2, M2.3, M2.5)

Verified with `next build` (Next.js 16.5.3). ○ = prerendered static, ◐ = partial prerender
(static shell + streamed request-time parts), ƒ = dynamic.

| Route | Build output | Strategy | Why |
| --- | --- | --- | --- |
| `/` | ○ revalidate 1m, expire 1h | ISR | Featured courts and counters change slowly; `cacheLife("minutes")`, tags `home`/`courts`. |
| `/venues` | ○ revalidate 1h, expire 1d | SSG | Changes only when an admin approves a venue; tag `venues`. |
| `/explore/<city>` | ○ ×3, revalidate 1m | SSG at build + ISR | `generateStaticParams` pre-builds the 3 cities. |
| `/explore/<city>/<area>[/<sport>]` | ◐ | ISR on first request | Deeper paths are rendered once, then served from the cache. |
| `/venues/<slug>` | ○ ×10, revalidate 1m; ◐ others | ISR + on-demand | Top 10 venues pre-built; tag `venue:<slug>`. |
| `/courts` | ◐ | Streaming SSR with cached data | Static heading shell; results depend on `searchParams` so they stream inside `<Suspense>`. Each filter combination is cached 60 s. |
| `/courts/<id>` | ◐ | ISR + on-demand, CSR, streaming | Court info cached (`court:<id>`, hours). Slot grid is client-rendered with SWR polling every 15 s. Reviews stream at request time (`connection()`) in their own `<Suspense>`. |
| `/help/...` | ○ | SSG | Static content, all paths from `generateStaticParams`. |
| `/api/courts/<id>/slots` | ƒ | Dynamic, `no-store` | Live availability, never cached. |
| `/api/revalidate` | ƒ | On-demand revalidation hook | `revalidateTag(tag, "max")`, Bearer `REVALIDATE_SECRET`. |

Cache tags: `courts`, `court:<id>`, `venues`, `venue:<slug>`, `home`, `sports`, `locations`.
Server Actions in Step 9 call `updateTag` for the editor's own change (read-your-writes) and
`revalidateTag(tag, "max")` for everything else.

Data rules:

- Server Components call the data layer (`src/lib/data/*`) directly; they never `fetch` our own
  Route Handlers. Only the browser calls `/api/...`.
- `"use cache"` functions take only serialisable arguments (ids, slugs, a filter object) and
  never read cookies or headers.
- Lists are built in one query each (joins plus a grouped ratings subquery), so there is no N+1.

### Two Cache Components pitfalls we hit

1. **Pool size vs parallel cached queries.** With `max: 3` connections, the home page's 4
   parallel `"use cache"` calls failed with "a 'use cache' function is awaiting a promise created
   outside it": the 4th query waited in postgres.js's queue for a connection held by another
   cache entry. The client now allows 10 connections. These are cheap connections to the
   Supavisor pooler, not to Postgres itself.
2. **"60 s ISR" must not mean `stale: 60`.** A cache with `stale` under 5 minutes is left out
   of the instant app shell, which made `/` report "URL data during prerendering". The built-in
   `minutes` profile (revalidate 60 s, expire 1 h, stale 5 min) gives the brief's 60-second ISR
   without that problem.

### After auth (Step 8): why public pages show ◐ instead of ○

The header now shows the logged-in user. That part reads the session cookie, so it is a
request-time hole inside `<Suspense>` (fallback: the guest links). Everything else on `/`,
`/venues`, `/explore/*` and `/help/*` is still prerendered and served from the static shell with
the same ISR lifetimes, so the build marks those routes ◐ (partial prerender) rather than ○.
Dashboards (`/account`, `/owner`, `/admin`) render only a static skeleton shell; their data is
private and always request-time.

## Atomic booking (M3.4)

`createBooking` (src/app/actions/player.ts) runs in one transaction:

1. `SELECT … FOR UPDATE` locks the requested slots in id order (no deadlocks between two
   multi-slot bookings).
2. All rules are re-checked on the locked rows: same court, court published, venue approved,
   slot available, in the future, within the 7-day window, at most 4 slots.
3. Insert the booking and its `booking_slots`, and mark the slots `booked`.

A second request for the same slot waits at step 1 and then fails the "available" check. The
partial unique index `booking_slots(slot_id) WHERE released_at IS NULL` is a database-level
backstop: even with a bug in step 2, Postgres rejects a second active booking of a slot (error
23505, shown to the user as "just booked by someone else"). Cancelling sets `released_at` and
frees the slot, so it can be booked again without deleting history.

### Concurrency test result

`node scripts/concurrency-test.mts 10`: 10 players book the same slot at the same moment, each
on its own database connection. Result: **booked=1, rejected=9**, one active booking on the slot.
The script removes its own test booking afterwards.

Finding: a first run with 20 parallel transactions through the **transaction pooler**
(port 6543) failed with `ECHECKOUTTIMEOUT`: every waiting transaction holds one of the free
tier's few server connections while it waits for the row lock. That is why the booking
transaction is kept very short: lock, check, three writes, commit, with no network calls in
between. A busier production system would add a per-slot advisory lock or a queue in front.

## Route Handlers (Section 6)

| Route | Method | Purpose | Caching |
| --- | --- | --- | --- |
| `/api/courts` | GET | JSON search with the same filters as `/courts` | `s-maxage=60, stale-while-revalidate=300` + `"use cache"` |
| `/api/courts/[id]/slots` | GET | Live availability for the slot grid | `no-store` |
| `/api/revalidate` | POST | On-demand revalidation by tag (Bearer secret) | n/a |
| `/api/health` | GET | Uptime check with DB round-trip time | `no-store` |

Mutations from the UI use Server Actions, not Route Handlers. Route Handlers are for outside
callers (monitors, scripts, a future mobile app).

## Image uploads (M3.6)

- Bucket `court-images` (public read) created by `npm run storage:setup`. The bucket itself
  enforces a 2 MB limit and JPEG/PNG/WebP types, and the Server Action checks the same rules
  plus the real file type from its first bytes.
- Only the server can write: uploads need the secret key, which never leaves the server.
  Verified: uploading without the key is rejected (400), and a text file is rejected (400).
- Files get random names (`courts/<id>/<uuid>.<ext>`), so a cached old photo can never be served
  in place of a new one. After a delete, the public URL can stay in Supabase's CDN cache for
  a short time; the object itself is removed at once (checked with the storage listing).

## End-to-end browser test (before first deploy)

Tested in the browser against the seeded Supabase database, then all test records were removed.

| Flow | Result |
| --- | --- |
| Logged-out visit to /account, /owner, /admin | Redirect to /login?next=… |
| Wrong password / correct password | Error message / redirect back to `next` |
| Player books 2 slots | Booking page with total; slots marked booked |
| Player cancels | Status cancelled; both slots available again, history kept |
| Favourite on / off | ♥ Saved, listed under Favourites, removed |
| Owner: other owner's court id | Not found (ownership in SQL) |
| Owner: generate 14 days of slots | 56 new slots (existing kept) |
| Owner: upload fake .png / real PNG / remove | Rejected by content / shown on public page at once / gone |
| Owner: confirm a reserved booking | Status confirmed; next actions shown |
| Owner visits /admin or /login | Sent to own dashboard |
| Admin: overview, reports, approve venue | Live numbers; venue appears on /venues on the next request |
| /api/revalidate without / wrong secret, bad tag | 401 / 401 / 400 |
| Register with errors, then valid owner sign-up | Fields kept; lands on "List your venue" |
| New owner creates venue and court | Venue pending with notice; court created, editor opened |

Bugs found and fixed during this test:

1. `SESSION_SECRET` was empty in `.env.local`, so every login failed. Regenerated; the app
   refuses to sign sessions with a secret under 32 characters.
2. Verifying the session token reads the clock, which Next.js forbids during prerendering;
   `getSession()` now calls `connection()` first.
3. React 19 resets a form after its action runs, so a validation error cleared what the user had
   typed. Actions now return the typed values (never the password) and forms refill from them.
4. The "Booked!" banner stayed visible after cancelling; it now shows only for reserved bookings.
