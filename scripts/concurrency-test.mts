/**
 * Concurrency test for atomic booking (M3.4).
 *
 * Fires N simultaneous booking transactions at the SAME free slot, each on
 * its own connection, using the same locking logic as createBooking():
 * SELECT ... FOR UPDATE, check status, insert booking + booking_slots, mark booked.
 * Expected: exactly 1 succeeds, N-1 are rejected, and the slot has exactly
 * one active booking.
 *
 * Run:  node scripts/concurrency-test.mts [attempts=10]
 * It cleans up after itself (deletes the test booking, frees the slot).
 */
import postgres from "postgres";

try { process.loadEnvFile(".env.local"); } catch { /* env from shell */ }
// Session pooler (DIRECT_URL): each test client keeps its own server connection.
// The free tier allows ~15 of them, so keep attempts at 10 or fewer.
const url = process.env.DIRECT_URL;
if (!url) throw new Error("DIRECT_URL is not set");
const attempts = Math.min(10, Number(process.argv[2] ?? 10));

const admin = postgres(url, { prepare: false, max: 1 });
const [target] = await admin`
  select s.id::int as id, s.price_paisa as price from slots s
  join courts c on c.id = s.court_id and c.status = 'published'
  join venues v on v.id = c.venue_id and v.status = 'approved'
  where s.status = 'available' and s.starts_at > now() + interval '1 day'
  order by s.id limit 1`;
// Remember bookings that already touch this slot (e.g. cancelled ones) so cleanup never deletes them.
const before = new Set((await admin`select booking_id::int as id from booking_slots where slot_id = ${target.id}`).map((r) => r.id));
const players = await admin`select id::int as id from users where role = 'player' order by id limit ${attempts}`;
console.log(`Slot ${target.id}: ${attempts} players try to book it at the same moment…`);

// One client per attempt so the transactions really run in parallel.
const clients = players.map(() => postgres(url, { prepare: false, max: 1 }));

async function attempt(i: number): Promise<"booked" | "rejected" | "unique-violation"> {
  const sql = clients[i];
  try {
    return await sql.begin(async (tx) => {
      const [slot] = await tx`select status from slots where id = ${target.id} for update`;
      if (slot.status !== "available") return "rejected" as const;
      const [b] = await tx`insert into bookings (player_id, status, total_paisa)
                           values (${players[i].id}, 'reserved', ${target.price}) returning id`;
      await tx`insert into booking_slots (booking_id, slot_id, unit_price_paisa) values (${b.id}, ${target.id}, ${target.price})`;
      await tx`update slots set status = 'booked' where id = ${target.id}`;
      return "booked" as const;
    });
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return "unique-violation";
    throw err;
  }
}

const started = performance.now();
const results = await Promise.all(players.map((_, i) => attempt(i)));
const ms = (performance.now() - started).toFixed(0);

const count = (r: string) => results.filter((x) => x === r).length;
const [{ active }] = await admin`
  select count(*)::int as active from booking_slots where slot_id = ${target.id} and released_at is null`;
console.log(`Finished in ${ms} ms: booked=${count("booked")}, rejected=${count("rejected")}, unique-violation=${count("unique-violation")}`);
console.log(`Active bookings on the slot: ${active}`);
const pass = count("booked") === 1 && active === 1;
console.log(pass ? "PASS: exactly one booking won." : "FAIL: double booking!");

// Clean up: remove the test booking and free the slot again.
await admin.begin(async (tx) => {
  const created = (await tx`select booking_id::int as id from booking_slots where slot_id = ${target.id}`)
    .map((r) => r.id)
    .filter((id) => !before.has(id));
  if (created.length) await tx`delete from bookings where id in ${tx(created)}`;
  await tx`update slots set status = 'available' where id = ${target.id}`;
});
await Promise.all([admin.end(), ...clients.map((c) => c.end())]);
process.exit(pass ? 0 : 1);
