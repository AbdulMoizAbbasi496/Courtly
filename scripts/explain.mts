/**
 * Prints EXPLAIN ANALYZE summaries for the app's heaviest queries (Step 13).
 * Run before and after adding indexes:  node scripts/explain.mts > docs/explain-<label>.txt
 * Read-only: every query is a SELECT.
 */
import postgres from "postgres";

try { process.loadEnvFile(".env.local"); } catch { /* env from shell */ }
const sql = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });

const queries: Record<string, string> = {
  "catalogue: padel in a Lahore area, cheapest first": `
    select c.id from courts c join venues v on v.id = c.venue_id and v.status = 'approved'
    join sports s on s.id = c.sport_id join locations l on l.id = c.location_id
    where c.status = 'published' and s.slug = 'padel' and l.id = 4
    order by c.base_price_paisa, c.id limit 12`,
  "catalogue: newest published courts": `
    select c.id from courts c where c.status = 'published' order by c.created_at desc nulls last, c.id limit 12`,
  "slot grid: one court, one day": `
    select s.id from slots s where s.court_id = 500
      and s.starts_at >= now() and s.starts_at < now() + interval '1 day' order by s.starts_at`,
  "reports: bookings by sport, last 30 days": `
    select c.sport_id, count(distinct b.id) from bookings b join booking_slots bs on bs.booking_id = b.id
    join slots s on s.id = bs.slot_id join courts c on c.id = s.court_id
    where b.created_at > now() - interval '30 days' group by c.sport_id`,
  "owner: bookings of one venue": `
    select b.id from bookings b join booking_slots bs on bs.booking_id = b.id join slots s on s.id = bs.slot_id
    join courts c on c.id = s.court_id where c.venue_id = 1 order by s.starts_at desc limit 25`,
};

for (const [label, q] of Object.entries(queries)) {
  const times: number[] = [];
  let plan = "";
  for (let i = 0; i < 3; i++) {
    const rows = await sql.unsafe(`explain (analyze, buffers, format text) ${q}`);
    const lines = rows.map((r) => r["QUERY PLAN"] as string);
    times.push(Number(lines.find((l) => l.startsWith("Execution Time"))?.match(/[\d.]+/)?.[0] ?? NaN));
    plan = lines.filter((l) => /Scan|Join|Sort|Aggregate|Limit/.test(l)).slice(0, 8).map((l) => l.replace(/\s+\(cost=[^)]*\)/, "")).join("\n");
  }
  console.log(`## ${label}\nmedian execution: ${times.sort((a, b) => a - b)[1].toFixed(2)} ms\n${plan}\n`);
}
await sql.end();
