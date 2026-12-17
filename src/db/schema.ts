/**
 * Courtly database schema (Drizzle ORM, PostgreSQL on Supabase).
 *
 * Mapping from the brief's suggested CampusMart model:
 *   users -> users, vendors -> venues, categories -> locations + sports,
 *   products -> courts, (new) slots, product_images -> court_images,
 *   orders -> bookings, order_items -> booking_slots, reviews -> reviews,
 *   wishlist_items -> favourites.
 *
 * Conventions:
 * - Ids are bigint identity columns (sequential, compact, good for keyset
 *   pagination). Returned to JS as numbers: our row counts are far below 2^53.
 * - Money is integer paisa (1 PKR = 100 paisa), never floating point.
 * - Timestamps are timestamptz (stored in UTC).
 * - Only foreign-key indexes are created here. Indexes for catalogue filters
 *   and sorting are added in Step 13 with EXPLAIN ANALYZE before/after evidence.
 */
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------- enums

export const userRole = pgEnum("user_role", ["player", "owner", "admin"]);
export const venueStatus = pgEnum("venue_status", ["pending", "approved", "suspended"]);
export const courtStatus = pgEnum("court_status", ["draft", "published"]);
export const slotStatus = pgEnum("slot_status", ["available", "booked", "blocked"]);
export const bookingStatus = pgEnum("booking_status", [
  "reserved", // created by the player, slot held
  "confirmed", // venue confirmed it
  "played", // happened; the player may now review the court
  "cancelled", // slot released
  "no_show", // player did not turn up
]);

// Shared column helpers
const id = () => bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity();
const fk = (name: string) => bigint(name, { mode: "number" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------------------------------------------------------------- users

export const users = pgTable(
  "users",
  {
    id: id(),
    // Stored lower-cased by the app; unique so one account per email.
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    role: userRole("role").notNull().default("player"),
    createdAt: createdAt(),
  },
  (t) => [check("users_email_lowercase", sql`${t.email} = lower(${t.email})`)],
);

// ---------------------------------------------------------------- reference data

/** Location tree: city -> area. path is the URL path, e.g. "lahore/dha". */
export const locations = pgTable(
  "locations",
  {
    id: id(),
    // Self-reference: the explicit AnyPgColumn return type breaks the circular
    // type inference of a table that points at itself.
    parentId: fk("parent_id").references((): AnyPgColumn => locations.id, {
      onDelete: "restrict",
    }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    path: text("path").notNull().unique(),
    depth: smallint("depth").notNull(), // 0 = city, 1 = area
  },
  (t) => [
    // Siblings cannot share a slug (two "dha" areas under one city).
    uniqueIndex("locations_parent_slug_unique").on(t.parentId, t.slug),
  ],
);

export const sports = pgTable("sports", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

// ---------------------------------------------------------------- venues (vendors)

export const venues = pgTable(
  "venues",
  {
    id: id(),
    ownerId: fk("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    locationId: fk("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    address: text("address").notNull(),
    phone: text("phone"),
    // Opening hours used to generate slots, e.g. 16:00-02:00 (wraps midnight).
    opensAt: smallint("opens_at").notNull().default(8), // hour 0-23
    closesAt: smallint("closes_at").notNull().default(24), // hour 1-24 (24 = midnight)
    status: venueStatus("status").notNull().default("pending"),
    createdAt: createdAt(),
  },
  (t) => [
    // FK index: "my venues" for an owner; also needed for fast FK checks.
    index("venues_owner_id_idx").on(t.ownerId),
    check("venues_opens_at_range", sql`${t.opensAt} between 0 and 23`),
    check("venues_closes_at_range", sql`${t.closesAt} between 1 and 24`),
  ],
);

// ---------------------------------------------------------------- courts (products)

export const courts = pgTable(
  "courts",
  {
    id: id(),
    venueId: fk("venue_id")
      .notNull()
      .references(() => venues.id, { onDelete: "cascade" }),
    sportId: fk("sport_id")
      .notNull()
      .references(() => sports.id, { onDelete: "restrict" }),
    // Copied from the venue when the court is created (denormalised) so the
    // catalogue can filter by location without joining venues on every query.
    locationId: fk("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    basePricePaisa: integer("base_price_paisa").notNull(),
    surface: text("surface"), // e.g. "artificial turf", "glass-walled"
    indoor: boolean("indoor").notNull().default(false),
    slotMinutes: smallint("slot_minutes").notNull().default(60),
    status: courtStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    // FK index: venue storefront lists its courts; cascade deletes use it.
    index("courts_venue_id_idx").on(t.venueId),
    // Step 13 (catalogue): filters are always "published + sport/location", sorts by price or date.
    index("courts_published_sport_location_idx").on(t.sportId, t.locationId).where(sql`${t.status} = 'published'`),
    index("courts_published_location_idx").on(t.locationId).where(sql`${t.status} = 'published'`),
    index("courts_published_price_idx").on(t.basePricePaisa, t.id).where(sql`${t.status} = 'published'`),
    index("courts_published_created_idx").on(t.createdAt.desc(), t.id).where(sql`${t.status} = 'published'`),
    check("courts_price_positive", sql`${t.basePricePaisa} > 0`),
    check("courts_slot_minutes", sql`${t.slotMinutes} in (30, 60, 90, 120)`),
  ],
);

export const courtImages = pgTable(
  "court_images",
  {
    id: id(),
    courtId: fk("court_id")
      .notNull()
      .references(() => courts.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    position: smallint("position").notNull(),
  },
  (t) => [
    // Also serves as the FK index (court_id is the leading column).
    uniqueIndex("court_images_court_position_unique").on(t.courtId, t.position),
    check("court_images_max_five", sql`${t.position} between 0 and 4`), // M3.6: up to 5 images
  ],
);

// ---------------------------------------------------------------- slots (stock)

/** One bookable time slot on one court. A slot is one unit of "stock". */
export const slots = pgTable(
  "slots",
  {
    id: id(),
    courtId: fk("court_id")
      .notNull()
      .references(() => courts.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    pricePaisa: integer("price_paisa").notNull(), // can differ from base (peak hours)
    status: slotStatus("status").notNull().default("available"),
  },
  (t) => [
    // No two slots on one court start at the same time. Also the FK index and
    // the index for "slots of court X on date D" (court_id, starts_at range).
    uniqueIndex("slots_court_starts_unique").on(t.courtId, t.startsAt),
    check("slots_time_order", sql`${t.endsAt} > ${t.startsAt}`),
    check("slots_price_positive", sql`${t.pricePaisa} > 0`),
  ],
);

// ---------------------------------------------------------------- bookings (orders)

export const bookings = pgTable(
  "bookings",
  {
    id: id(),
    playerId: fk("player_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: bookingStatus("status").notNull().default("reserved"),
    totalPaisa: integer("total_paisa").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    // FK index + "my bookings, newest first".
    index("bookings_player_created_idx").on(t.playerId, t.createdAt.desc()),
    check("bookings_total_positive", sql`${t.totalPaisa} > 0`),
    // Step 13: admin reports filter bookings by date.
    index("bookings_created_at_idx").on(t.createdAt),
  ],
);

/** The slots in a booking (a booking can cover consecutive slots). */
export const bookingSlots = pgTable(
  "booking_slots",
  {
    id: id(),
    bookingId: fk("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    slotId: fk("slot_id")
      .notNull()
      .references(() => slots.id, { onDelete: "restrict" }),
    unitPricePaisa: integer("unit_price_paisa").notNull(), // price at booking time
    // Set when the booking is cancelled, so the slot can be booked again
    // while this row stays as history.
    releasedAt: timestamp("released_at", { withTimezone: true }),
  },
  (t) => [
    index("booking_slots_booking_id_idx").on(t.bookingId),
    // Step 13: reports and owner views join booking_slots by slot_id, released rows included.
    index("booking_slots_slot_id_idx").on(t.slotId),
    // Second guard against double booking (the first is the conditional
    // UPDATE in Step 10): a slot can be in only ONE active booking.
    // Partial unique index: cancelled rows (released_at set) do not count.
    uniqueIndex("booking_slots_active_slot_unique")
      .on(t.slotId)
      .where(sql`${t.releasedAt} is null`),
  ],
);

// ---------------------------------------------------------------- reviews, favourites

export const reviews = pgTable(
  "reviews",
  {
    id: id(),
    courtId: fk("court_id")
      .notNull()
      .references(() => courts.id, { onDelete: "cascade" }),
    userId: fk("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: smallint("rating").notNull(),
    body: text("body").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [
    // One review per player per court; also the FK index for court_id.
    uniqueIndex("reviews_court_user_unique").on(t.courtId, t.userId),
    index("reviews_user_id_idx").on(t.userId),
    check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  ],
);

export const favourites = pgTable(
  "favourites",
  {
    userId: fk("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courtId: fk("court_id")
      .notNull()
      .references(() => courts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    // The primary key (user_id, court_id) is the index for "my favourites".
    primaryKey({ columns: [t.userId, t.courtId] }),
    // FK index for court deletes cascading to favourites.
    index("favourites_court_id_idx").on(t.courtId),
  ],
);
