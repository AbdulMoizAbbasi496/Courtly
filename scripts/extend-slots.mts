/**
 * Adds bookable slots for the next N days to every published court of an
 * approved venue. Only inserts: existing slots and bookings are never touched.
 * Keeps the live demo bookable after the seeded week has passed.
 * Run:  node scripts/extend-slots.mts [days=14]
 */
import postgres from "postgres";

try { process.loadEnvFile(".env.local"); } catch { /* env from shell */ }
const sql = postgres(process.env.DIRECT_URL!, { max: 1, prepare: false });
const days = Math.min(30, Math.max(1, Number(process.argv[2] ?? 14)));
const result = await sql`
  insert into slots (court_id, starts_at, ends_at, price_paisa, status)
  select c.id, t.local at time zone 'Asia/Karachi',
         (t.local + make_interval(mins => c.slot_minutes)) at time zone 'Asia/Karachi',
         case when extract(isodow from t.local) >= 6 or extract(hour from t.local) >= 19
              then (round(c.base_price_paisa * 1.2 / 10000.0) * 10000)::int else c.base_price_paisa end,
         'available'
  from courts c
  join venues v on v.id = c.venue_id and v.status = 'approved'
  cross join generate_series(0, ${days - 1}::int) as d(n)
  cross join lateral (select ((now() at time zone 'Asia/Karachi')::date + d.n)::timestamp as day) dd
  cross join lateral generate_series(
    dd.day + make_interval(hours => case when extract(isodow from dd.day) >= 6 then least(9, v.opens_at) else v.opens_at end),
    dd.day + make_interval(hours => v.closes_at) - make_interval(mins => c.slot_minutes),
    make_interval(mins => c.slot_minutes)) as t(local)
  where c.status = 'published' and t.local at time zone 'Asia/Karachi' > now()
  on conflict (court_id, starts_at) do nothing`;
console.log(`${result.count} slots added for the next ${days} days`);
await sql.end();
