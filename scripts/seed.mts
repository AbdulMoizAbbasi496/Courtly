/**
 * Seeds the database with realistic data for performance work (M2.1):
 * 3 cities / 18 areas, 4 sports, 500 users, 50 venues, 2,000 courts,
 * ~200k+ slots (15 days), 5,000 bookings, reviews and favourites.
 *
 * Run:  npm run db:seed          (uses DIRECT_URL from .env.local)
 *
 * WARNING: it first EMPTIES every Courtly table (TRUNCATE ... RESTART IDENTITY).
 * It refuses to run when NODE_ENV=production.
 *
 * Design notes:
 * - Deterministic random numbers (fixed seed), so every run produces the
 *   same venues, courts and users; only slot dates follow "today".
 * - Every row gets an explicit id (OVERRIDING SYSTEM VALUE), so relations are
 *   built in memory without reading ids back. Sequences are reset afterwards.
 * - Rows are sent as one JSON parameter per batch and expanded with
 *   jsonb_to_recordset: few round trips, low memory, no parameter limit.
 * - Times are Asia/Karachi (UTC+5, no daylight saving), stored as UTC.
 */
import bcrypt from "bcryptjs";
import postgres from "postgres";

try {
  process.loadEnvFile(".env.local");
} catch {
  /* variables may come from the environment */
}

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed with NODE_ENV=production.");
  process.exit(1);
}
const url = process.env.DIRECT_URL;
if (!url) {
  console.error("DIRECT_URL is not set (see .env.example).");
  process.exit(1);
}

/** Demo password for every seeded account. Test value only; documented in README. */
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "Courtly123!";
const DAYS_BACK = 7;
const DAYS_AHEAD = 7;
const BATCH = 4000;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // Asia/Karachi = UTC+5

// ------------------------------------------------------------ random helpers

let state = 20261217;
function rand() {
  // mulberry32: small, fast, deterministic
  state |= 0;
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)];
const chance = (p: number) => rand() < p;
const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// ------------------------------------------------------------ reference data

const CITIES: Record<string, { name: string; areas: string[] }> = {
  lahore: { name: "Lahore", areas: ["DHA", "Gulberg", "Johar Town", "Model Town", "Bahria Town", "Wapda Town"] },
  karachi: { name: "Karachi", areas: ["DHA", "Clifton", "Gulshan-e-Iqbal", "PECHS", "North Nazimabad", "Bahadurabad"] },
  islamabad: { name: "Islamabad", areas: ["F-7", "F-10", "G-11", "E-11", "DHA", "Bahria Town"] },
};

const SPORTS = [
  { slug: "padel", name: "Padel", price: [4000, 8000], unit: "Padel Court", surfaces: ["glass-walled", "panoramic glass"] },
  { slug: "futsal", name: "Futsal", price: [3000, 6000], unit: "Futsal Pitch", surfaces: ["artificial turf", "rubber"] },
  { slug: "cricket", name: "Indoor cricket", price: [2500, 5000], unit: "Cricket Lane", surfaces: ["artificial turf", "matting"] },
  { slug: "badminton", name: "Badminton", price: [1000, 2500], unit: "Badminton Court", surfaces: ["wooden", "synthetic"] },
] as const;

const FIRST = ["Ali", "Ahmed", "Hamza", "Usman", "Bilal", "Hassan", "Zain", "Saad", "Omar", "Fahad", "Danish", "Talha",
  "Ayesha", "Fatima", "Zara", "Hira", "Maryam", "Sana", "Iqra", "Noor", "Amna", "Mahnoor", "Areeba", "Laiba",
  "Abdullah", "Hamid", "Imran", "Kashif", "Rizwan", "Shahzaib", "Umer", "Waqas", "Yasir", "Zubair", "Moiz", "Faizan"];
const LAST = ["Khan", "Ahmed", "Malik", "Butt", "Chaudhry", "Sheikh", "Qureshi", "Siddiqui", "Raza", "Hussain",
  "Abbasi", "Mirza", "Rana", "Javed", "Iqbal", "Aslam", "Akhtar", "Shah", "Baig", "Hashmi"];
const VENUE_PREFIX = ["Smash", "Ace", "Rally", "Kickoff", "Goal Line", "Baseline", "Center Court", "Net Play",
  "Pitch Perfect", "Urban", "Prime", "Velocity", "Volley", "Striker", "Champions", "Greenfield", "Skyline",
  "Royal", "Metro", "Pace"];
const VENUE_SUFFIX = ["Arena", "Sports Complex", "Courts", "Club", "Sports Hub", "Athletic Club"];
const REVIEW_TEXT = [
  "Great court and friendly staff.", "Lights were bright and the surface was in good shape.",
  "Booking was smooth, will play here again.", "Parking was a bit tight on the weekend.",
  "Changing rooms could be cleaner.", "Best court in the area for evening games.",
  "Good value for the price.", "Started 10 minutes late but staff made up for it.",
  "Air conditioning made a big difference.", "Nets and walls are well maintained.",
];

// ------------------------------------------------------------ build rows in memory

type Row = Record<string, string | number | boolean | null>;

const locations: Row[] = [];
const areaIds: number[] = [];
for (const [citySlug, city] of Object.entries(CITIES)) {
  const cityId = locations.length + 1;
  locations.push({ id: cityId, parent_id: null, slug: citySlug, name: city.name, path: citySlug, depth: 0 });
  for (const area of city.areas) {
    const id = locations.length + 1;
    const slug = slugify(area);
    locations.push({ id, parent_id: cityId, slug, name: area, path: `${citySlug}/${slug}`, depth: 1 });
    areaIds.push(id);
  }
}

const sports: Row[] = SPORTS.map((s, i) => ({ id: i + 1, slug: s.slug, name: s.name }));

console.log("Hashing demo password…");
const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

// Users: 1 admin, 50 owners, 449 players. The first of each role is a demo login.
const users: Row[] = [];
const ownerIds: number[] = [];
const playerIds: number[] = [];
const usedEmails = new Set<string>();
function addUser(role: "admin" | "owner" | "player", demoEmail?: string) {
  const id = users.length + 1;
  const first = pick(FIRST);
  const last = pick(LAST);
  let email = demoEmail ?? `${first}.${last}${id}@example.com`.toLowerCase();
  while (usedEmails.has(email)) email = `${id}.${email}`;
  usedEmails.add(email);
  users.push({
    id,
    email,
    password_hash: passwordHash,
    name: `${first} ${last}`,
    phone: `+92 3${int(0, 4)}${int(0, 9)} ${int(1000000, 9999999)}`,
    role,
    created_at: new Date(Date.now() - int(30, 400) * 86_400_000).toISOString(),
  });
  if (role === "owner") ownerIds.push(id);
  if (role === "player") playerIds.push(id);
}
addUser("admin", "admin@courtly.test");
addUser("owner", "owner@courtly.test");
for (let i = 1; i < 50; i++) addUser("owner");
addUser("player", "player@courtly.test");
while (users.length < 500) addUser("player");

// Venues: one per owner. 45 approved, 3 pending, 2 suspended.
const venues: Row[] = [];
const venueMeta: { id: number; locationId: number; opensAt: number; closesAt: number; approved: boolean; sports: number[] }[] = [];
const usedSlugs = new Set<string>();
ownerIds.forEach((ownerId, i) => {
  const id = i + 1;
  const locationId = pick(areaIds);
  const loc = locations[locationId - 1];
  const name = `${pick(VENUE_PREFIX)} ${pick(VENUE_SUFFIX)}`;
  let slug = slugify(`${name} ${loc.slug}`);
  if (usedSlugs.has(slug)) slug = `${slug}-${id}`;
  usedSlugs.add(slug);
  const status = i >= 48 ? "suspended" : i >= 45 ? "pending" : "approved";
  const opensAt = int(14, 17); // weekday opening hour; weekends open at 9
  const closesAt = pick([23, 24]);
  // Each venue offers 1-3 sports.
  const sportCount = int(1, 3);
  const venueSports = [...new Set(Array.from({ length: sportCount }, () => int(1, SPORTS.length)))];
  venues.push({
    id, owner_id: ownerId, location_id: locationId, slug, name,
    description: `${name} offers ${venueSports.map((s) => SPORTS[s - 1].name.toLowerCase()).join(", ")} in ${loc.name}.`,
    address: `Plot ${int(1, 250)}, Block ${pick(["A", "B", "C", "D", "E"])}, ${loc.name}`,
    phone: `+92 3${int(0, 4)}${int(0, 9)} ${int(1000000, 9999999)}`,
    opens_at: opensAt, closes_at: closesAt, status,
    created_at: new Date(Date.now() - int(60, 500) * 86_400_000).toISOString(),
  });
  venueMeta.push({ id, locationId, opensAt, closesAt, approved: status === "approved", sports: venueSports });
});

// Courts: exactly 2,000, spread unevenly over venues (20-60 each).
const courts: Row[] = [];
const courtMeta: { id: number; venue: (typeof venueMeta)[number]; price: number; published: boolean }[] = [];
const perVenue = venueMeta.map(() => int(20, 60));
const scale = 2000 / perVenue.reduce((a, b) => a + b, 0);
let counts = perVenue.map((n) => Math.max(1, Math.round(n * scale)));
counts[0] += 2000 - counts.reduce((a, b) => a + b, 0); // fix rounding so total is 2,000
counts = counts.map((n) => Math.max(1, n));
venueMeta.forEach((venue, vi) => {
  const numbering = new Map<number, number>();
  for (let k = 0; k < counts[vi]; k++) {
    const id = courts.length + 1;
    const sportId = pick(venue.sports);
    const sport = SPORTS[sportId - 1];
    const n = (numbering.get(sportId) ?? 0) + 1;
    numbering.set(sportId, n);
    const indoor = sport.slug === "badminton" || sport.slug === "cricket" || chance(0.3);
    const price = int(sport.price[0] / 100, sport.price[1] / 100) * 100 * 100; // round PKR 100s, in paisa
    const published = chance(0.95);
    courts.push({
      id, venue_id: venue.id, sport_id: sportId, location_id: venue.locationId,
      title: `${sport.unit} ${n}${indoor ? " (Indoor)" : ""}`,
      description: `${indoor ? "Indoor" : "Outdoor"} ${sport.name.toLowerCase()} with ${pick(sport.surfaces)} surface and floodlights.`,
      base_price_paisa: price, surface: pick(sport.surfaces), indoor, slot_minutes: 60,
      status: published ? "published" : "draft",
      created_at: new Date(Date.now() - int(10, 300) * 86_400_000).toISOString(),
      updated_at: new Date(Date.now() - int(0, 10) * 86_400_000).toISOString(),
    });
    courtMeta.push({ id, venue, price, published });
  }
});

// Slots: every published court of an approved venue, DAYS_BACK..DAYS_AHEAD.
// Peak price (+20%) from 19:00 and all day on weekends.
const nowMs = Date.now();
const todayPkt = new Date(nowMs + PKT_OFFSET_MS);
const todayStartUtc = Date.UTC(todayPkt.getUTCFullYear(), todayPkt.getUTCMonth(), todayPkt.getUTCDate()) - PKT_OFFSET_MS;
type SlotMeta = { id: number; courtId: number; start: number; price: number };
const slots: Row[] = [];
const slotMeta: SlotMeta[] = [];
const slotsByCourt = new Map<number, SlotMeta[]>();
for (const court of courtMeta) {
  if (!court.published || !court.venue.approved) continue;
  const list: SlotMeta[] = [];
  for (let d = -DAYS_BACK; d <= DAYS_AHEAD; d++) {
    const dayStart = todayStartUtc + d * 86_400_000;
    const weekday = new Date(dayStart + PKT_OFFSET_MS).getUTCDay(); // 0 Sun, 6 Sat
    const weekend = weekday === 0 || weekday === 6;
    const open = weekend ? 9 : court.venue.opensAt;
    for (let h = open; h < court.venue.closesAt; h++) {
      const start = dayStart + h * 3_600_000;
      const peak = weekend || h >= 19;
      const price = peak ? Math.round((court.price * 1.2) / 10000) * 10000 : court.price;
      const meta = { id: slots.length + 1, courtId: court.id, start, price };
      slots.push({
        id: meta.id, court_id: court.id,
        starts_at: new Date(start).toISOString(), ends_at: new Date(start + 3_600_000).toISOString(),
        price_paisa: price, status: chance(0.01) ? "blocked" : "available",
      });
      slotMeta.push(meta);
      list.push(meta);
    }
  }
  slotsByCourt.set(court.id, list);
}

// Bookings: 5,000. 80% one slot, 20% two consecutive slots on one court.
const bookings: Row[] = [];
const bookingSlots: Row[] = [];
const playedPairs: { userId: number; courtId: number; at: number }[] = [];
const taken = new Set<number>();
const demoPlayerId = playerIds[0];
while (bookings.length < 5000) {
  const first = pick(slotMeta);
  const slotRow = slots[first.id - 1];
  if (taken.has(first.id) || slotRow.status === "blocked") continue;
  const courtSlots = slotsByCourt.get(first.courtId)!;
  const group = [first];
  if (chance(0.2)) {
    const next = courtSlots.find((s) => s.start === first.start + 3_600_000);
    if (next && !taken.has(next.id) && slots[next.id - 1].status !== "blocked") group.push(next);
  }
  const id = bookings.length + 1;
  // The demo player gets the first 12 bookings so their account has history.
  const playerId = id <= 12 ? demoPlayerId : pick(playerIds);
  const past = first.start < nowMs;
  const r = rand();
  const status = past
    ? r < 0.75 ? "played" : r < 0.85 ? "no_show" : "cancelled"
    : r < 0.4 ? "reserved" : r < 0.9 ? "confirmed" : "cancelled";
  const createdAt = Math.min(nowMs - 60_000, first.start - int(1, 72) * 3_600_000);
  const cancelled = status === "cancelled";
  bookings.push({
    id, player_id: playerId, status,
    total_paisa: group.reduce((sum, s) => sum + s.price, 0),
    created_at: new Date(createdAt).toISOString(),
  });
  for (const s of group) {
    taken.add(s.id);
    bookingSlots.push({
      id: bookingSlots.length + 1, booking_id: id, slot_id: s.id, unit_price_paisa: s.price,
      released_at: cancelled ? new Date(createdAt + int(1, 24) * 3_600_000).toISOString() : null,
    });
    // A cancelled booking frees its slot; every other status holds it.
    if (!cancelled) slots[s.id - 1].status = "booked";
    else taken.delete(s.id);
  }
  if (status === "played") playedPairs.push({ userId: playerId, courtId: first.courtId, at: first.start });
}

// Reviews: ~40% of played bookings, one per (court, player).
const reviews: Row[] = [];
const reviewed = new Set<string>();
for (const p of playedPairs) {
  const key = `${p.courtId}:${p.userId}`;
  if (reviewed.has(key) || !chance(0.4)) continue;
  reviewed.add(key);
  const rating = pick([3, 4, 4, 4, 5, 5, 5, 5, 2, 1]);
  reviews.push({
    id: reviews.length + 1, court_id: p.courtId, user_id: p.userId, rating,
    body: pick(REVIEW_TEXT), created_at: new Date(Math.min(nowMs, p.at + int(2, 48) * 3_600_000)).toISOString(),
  });
}

// Favourites: each player saves 0-6 published courts.
const favourites: Row[] = [];
const publishedCourtIds = courtMeta.filter((c) => c.published && c.venue.approved).map((c) => c.id);
for (const userId of playerIds) {
  const chosen = new Set<number>();
  for (let k = int(0, 6); k > 0; k--) chosen.add(pick(publishedCourtIds));
  for (const courtId of chosen) {
    favourites.push({ user_id: userId, court_id: courtId, created_at: new Date(nowMs - int(0, 90) * 86_400_000).toISOString() });
  }
}

// ------------------------------------------------------------ write to Postgres

const sql = postgres(url, { max: 1, onnotice: () => {} });

/** Inserts rows in batches: one JSON parameter per batch, expanded in SQL. */
async function insert(table: string, columns: Record<string, string>, rows: Row[], identity = true) {
  const cols = Object.keys(columns);
  const colList = cols.map((c) => `"${c}"`).join(", ");
  const recordDef = cols.map((c) => `"${c}" ${columns[c].replace(/::.*/, "")}`).join(", ");
  const selectList = cols.map((c) => (columns[c].includes("::") ? `"${c}"::${columns[c].split("::")[1]}` : `"${c}"`)).join(", ");
  const overriding = identity ? "overriding system value" : "";
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    await sql.unsafe(
      `insert into "${table}" (${colList}) ${overriding}
       select ${selectList} from jsonb_to_recordset($1::text::jsonb) as x(${recordDef})`,
      [JSON.stringify(chunk)],
    );
  }
  if (identity) {
    await sql.unsafe(`select setval(pg_get_serial_sequence('public."${table}"', 'id'), (select max(id) from "${table}"))`);
  }
  console.log(`  ${table.padEnd(14)} ${rows.length.toLocaleString().padStart(8)} rows`);
}

const started = performance.now();
console.log("Emptying tables…");
await sql`truncate table favourites, reviews, booking_slots, bookings, slots, court_images, courts, venues, sports, locations, users restart identity cascade`;

console.log("Inserting…");
await insert("locations", { id: "bigint", parent_id: "bigint", slug: "text", name: "text", path: "text", depth: "smallint" }, locations);
await insert("sports", { id: "bigint", slug: "text", name: "text" }, sports);
await insert("users", { id: "bigint", email: "text", password_hash: "text", name: "text", phone: "text", role: "text::user_role", created_at: "timestamptz" }, users);
await insert("venues", { id: "bigint", owner_id: "bigint", location_id: "bigint", slug: "text", name: "text", description: "text", address: "text", phone: "text", opens_at: "smallint", closes_at: "smallint", status: "text::venue_status", created_at: "timestamptz" }, venues);
await insert("courts", { id: "bigint", venue_id: "bigint", sport_id: "bigint", location_id: "bigint", title: "text", description: "text", base_price_paisa: "integer", surface: "text", indoor: "boolean", slot_minutes: "smallint", status: "text::court_status", created_at: "timestamptz", updated_at: "timestamptz" }, courts);
await insert("slots", { id: "bigint", court_id: "bigint", starts_at: "timestamptz", ends_at: "timestamptz", price_paisa: "integer", status: "text::slot_status" }, slots);
await insert("bookings", { id: "bigint", player_id: "bigint", status: "text::booking_status", total_paisa: "integer", created_at: "timestamptz" }, bookings);
await insert("booking_slots", { id: "bigint", booking_id: "bigint", slot_id: "bigint", unit_price_paisa: "integer", released_at: "timestamptz" }, bookingSlots);
await insert("reviews", { id: "bigint", court_id: "bigint", user_id: "bigint", rating: "smallint", body: "text", created_at: "timestamptz" }, reviews);
await insert("favourites", { user_id: "bigint", court_id: "bigint", created_at: "timestamptz" }, favourites, false);

console.log("Updating planner statistics (ANALYZE)…");
await sql`analyze`;
await sql.end();
console.log(`Done in ${((performance.now() - started) / 1000).toFixed(1)} s.`);
