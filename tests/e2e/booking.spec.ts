import { expect, test, type APIResponse } from "@playwright/test";
import postgres from "postgres";

/**
 * The brief's end-to-end flow: register, browse, reserve, view the booking.
 * Every run makes its own user and removes that user's data afterwards.
 */
try { process.loadEnvFile(".env.local"); } catch { /* env from CI */ }
const email = `e2e-${Date.now()}@courtly.test`;

test.afterAll(async () => {
  const sql = postgres(process.env.DIRECT_URL!, { max: 1, prepare: false });
  await sql.begin(async (tx) => {
    const [user] = await tx`select id from users where email = ${email}`;
    if (!user) return;
    await tx`update slots set status = 'available' where id in (
      select bs.slot_id from booking_slots bs join bookings b on b.id = bs.booking_id where b.player_id = ${user.id} and bs.released_at is null)`;
    await tx`delete from bookings where player_id = ${user.id}`;
    await tx`delete from users where id = ${user.id}`;
  });
  await sql.end();
});

test("a new player registers, finds a court, books a slot, sees it and cancels it", async ({ page }) => {
  // Browse as a visitor, then open a court.
  await page.goto("/courts?sport=padel&city=lahore&sort=price_asc");
  await expect(page.getByRole("heading", { level: 1, name: "Find a court" })).toBeVisible();
  const card = page.locator('main a[href^="/courts/"]').filter({ has: page.locator("h3") }).nth(5);
  const courtPath = (await card.getAttribute("href"))!;
  await card.click();
  await expect(page).toHaveURL(courtPath);
  const title = await page.getByRole("heading", { level: 1 }).innerText();

  // Private pages send visitors to login and remember where they were going.
  await page.goto("/account/bookings");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fbookings/);

  // Register.
  await page.goto("/register");
  await page.getByLabel("Full name").fill("E2E Player");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("E2e-Test-12345");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();

  // Reserve the first free slot of the last bookable day.
  await page.goto(courtPath);
  const slots = page.getByRole("region", { name: "Available slots" });
  const lastDay = slots.getByRole("tab").last();
  await lastDay.click();
  await expect(lastDay).toHaveAttribute("aria-selected", "true");
  await slots.locator("button[aria-pressed=false]").first().click();
  await page.getByRole("button", { name: "Book now" }).click();

  // View the booking, then cancel it.
  await expect(page).toHaveURL(/\/account\/bookings\/\d+/);
  await expect(page.getByText("Booked! Your slot is reserved.")).toBeVisible();
  await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Cancelled", { exact: false }).first()).toBeVisible();
});

test("a booking that belongs to someone else looks like it does not exist", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("player@courtly.test");
  await page.getByLabel("Password").fill("Courtly123!");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  const sql = postgres(process.env.DIRECT_URL!, { max: 1, prepare: false });
  const [other] = await sql`select id from bookings where player_id <> (select id from users where email = 'player@courtly.test') limit 1`;
  await sql.end();
  await page.goto(`/account/bookings/${other.id}`);
  await expect(page.getByText(/not found|does not exist/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel booking" })).toHaveCount(0);
});

test("next/previous paging with the keyset cursor never repeats a court", async ({ request }) => {
  const seen = new Set<number>();
  let cursor: string | null = null;
  for (let i = 0; i < 5; i++) {
    const res: APIResponse = await request.get(`/api/courts?sort=rating${cursor ? `&cursor=${cursor}` : ""}`);
    expect(res.status()).toBe(200);
    const body: { courts: { id: number }[]; nextCursor: string | null } = await res.json();
    for (const c of body.courts) {
      expect(seen.has(c.id)).toBe(false);
      seen.add(c.id);
    }
    cursor = body.nextCursor;
  }
  expect(seen.size).toBe(60);
  expect((await request.get("/api/courts?sort=newest&cursor=garbage")).status()).toBe(400);
});
