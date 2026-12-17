-- Custom SQL migration file, put your code below! --

-- Supabase exposes every table in the "public" schema through its REST API
-- (PostgREST), callable with the project's public "anon" key. Courtly does not
-- use that API: the Next.js server talks to Postgres directly as the table
-- owner, which bypasses RLS. Enabling RLS with NO policies therefore denies
-- all REST API access (anon and authenticated roles) while the app keeps
-- working. Without this, anyone with the anon key could read users.password_hash.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "locations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "venues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "courts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "court_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "slots" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "bookings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "booking_slots" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "favourites" ENABLE ROW LEVEL SECURITY;
