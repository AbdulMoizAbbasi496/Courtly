/**
 * Query evidence for the report (M4.1, M4.4). Read-only.
 *   1. N+1: the catalogue page written naively vs as one joined query.
 *   2. Pagination: OFFSET vs keyset at shallow and deep positions.
 *   3. Slowest statements recorded by pg_stat_statements.
 * Run:  node scripts/query-evidence.mts > docs/query-evidence.txt
 */
import postgres from "postgres";

try { process.loadEnvFile(".env.local"); } catch { /* env from shell */ }
let queries = 0;
const sql = postgres(process.env.DIRECT_URL!, { max: 1, prepare: false, onnotice: () => {}, debug: () => { queries++; } });
await sql`select 1`; // open the connection before timing anything

// ---------------------------------------------------------------- 1. N+1
async function naive() {
  const courts = await sql`select * from courts where status = 'published' order by id limit 12`;
  for (const c of courts) {
    await sql`select name, slug from venues where id = ${c.venue_id}`;
    await sql`select name from sports where id = ${c.sport_id}`;
    await sql`select l.name, city.name from locations l join locations city on city.id = l.parent_id where l.id = ${c.location_id}`;
    await sql`select avg(rating), count(*) from reviews where court_id = ${c.id}`;
  }
}
const joined = () => sql`
  select c.id, c.title, v.name, s.name, l.name, city.name, r.avg_rating, r.review_count
  from courts c join venues v on v.id = c.venue_id join sports s on s.id = c.sport_id
  join locations l on l.id = c.location_id join locations city on city.id = l.parent_id
  left join (select court_id, avg(rating) avg_rating, count(*) review_count from reviews group by court_id) r on r.court_id = c.id
  where c.status = 'published' order by c.id limit 12`;

console.log("## N+1: 12 court cards with venue, sport, area and rating");
for (const [name, fn] of [["naive (one query per relation per card)", naive], ["joined (the app's query)", joined]] as const) {
  const ms: number[] = [];
  let n = 0;
  for (let i = 0; i < 3; i++) {
    queries = 0;
    const t = performance.now();
    await fn();
    ms.push(performance.now() - t);
    n = queries;
  }
  console.log(`${name}: ${n} queries, median ${ms.sort((a, b) => a - b)[1].toFixed(0)} ms including network`);
}

// ---------------------------------------------------------------- 2. pagination
async function explain(q: string) {
  const runs: { ms: number; plan: string[] }[] = [];
  for (let i = 0; i < 5; i++) {
    const rows = await sql.unsafe(`explain (analyze, buffers) ${q}`);
    const plan = rows.map((r) => r["QUERY PLAN"] as string);
    runs.push({ ms: Number(plan.find((l) => l.startsWith("Execution Time"))!.match(/[\d.]+/)![0]), plan });
  }
  const mid = runs.sort((a, b) => a.ms - b.ms)[2];
  const scan = mid.plan.find((l) => /Scan/.test(l))!.trim().replace(/\s+\(cost=[^)]*\)/, "");
  const buffers = mid.plan.find((l) => /Buffers/.test(l))?.trim();
  return `${mid.ms.toFixed(3)} ms | ${buffers} | ${scan}`;
}
async function compare(label: string, table: string, where: string, cols: string, depths: number[]) {
  console.log(`\n## OFFSET vs keyset: ${label}`);
  for (const depth of depths) {
    const base = `select id, ${cols} from ${table} where ${where}`;
    const [prev] = depth ? await sql.unsafe(`select id::text, ${cols}::text as k from ${table} where ${where} order by ${cols}, id limit 1 offset ${depth - 1}`) : [null];
    const key = prev ? `and (${cols}, id) > ('${prev.k}', ${prev.id})` : "";
    console.log(`skip ${depth}: OFFSET ${await explain(`${base} order by ${cols}, id limit 12 offset ${depth}`)}`);
    console.log(`skip ${depth}: keyset ${await explain(`${base} ${key} order by ${cols}, id limit 12`)}`);
  }
}
await compare("catalogue, cheapest first", "courts", "status = 'published'", "base_price_paisa", [0, 600, 1680]);
await compare("slots of the whole platform by court (442k rows, to show the trend)", "slots", "true", "court_id", [0, 50000, 200000]);

// ---------------------------------------------------------------- 3. slow queries
console.log("\n## pg_stat_statements: slowest app statements by mean time (SELECTs called 3+ times)");
const slow = await sql`
  select calls::int, round(mean_exec_time::numeric, 2)::float8 as mean, round(max_exec_time::numeric, 1)::float8 as max,
         left(regexp_replace(query, '\\s+', ' ', 'g'), 110) as q
  from pg_stat_statements s join pg_database d on d.oid = s.dbid
  where d.datname = current_database() and query ilike '%from%' and query ilike 'select%' and calls >= 3
    and query ~* '(courts|bookings|slots|venues)' and query !~* 'pg_|explain'
  order by mean_exec_time desc limit 6`;
for (const r of slow) console.log(`${r.mean} ms mean, ${r.max} ms max, ${r.calls} calls | ${r.q}`);
await sql.end();
