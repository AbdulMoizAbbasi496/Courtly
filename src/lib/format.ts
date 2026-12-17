// Pure formatting helpers shared by server and client code (unit-tested in Step 16).

/** Courtly operates in Pakistan: all times are shown in Asia/Karachi (UTC+5, no DST). */
export const TIME_ZONE = "Asia/Karachi";
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

/** 480000 paisa -> "Rs 4,800". Money is stored as integer paisa (1 PKR = 100 paisa). */
export function formatPrice(paisa: number): string {
  const rupees = paisa / 100;
  return `Rs ${rupees.toLocaleString("en-PK", { maximumFractionDigits: rupees % 1 === 0 ? 0 : 2 })}`;
}

/** PKR entered by a user (e.g. "4500") -> paisa, or null if not a valid amount. */
export function rupeesToPaisa(value: string | undefined | null): number | null {
  if (!value || !/^\d{1,7}$/.test(value.trim())) return null;
  return Number(value.trim()) * 100;
}

/** "2026-12-17" for the current date in Karachi. */
export function todayInKarachi(now: Date = new Date()): string {
  return new Date(now.getTime() + PKT_OFFSET_MS).toISOString().slice(0, 10);
}

/** Validates a YYYY-MM-DD string and returns it, or null. */
export function parseDateParam(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : value;
}

/** UTC instants for the start and end of a Karachi calendar day. */
export function karachiDayRange(date: string): { start: Date; end: Date } {
  const start = new Date(new Date(`${date}T00:00:00Z`).getTime() - PKT_OFFSET_MS);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

/** Adds whole days to a YYYY-MM-DD string. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const timeFormat = new Intl.DateTimeFormat("en-PK", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const dateFormat = new Intl.DateTimeFormat("en-PK", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** "7:00 pm" in Karachi time. */
export function formatTime(value: Date | string): string {
  return timeFormat.format(new Date(value)).toLowerCase();
}

/** "Wed, 17 Dec" in Karachi time. */
export function formatDate(value: Date | string): string {
  return dateFormat.format(new Date(value));
}

/** "4.3" from an average rating, or null when there are no reviews. */
export function formatRating(avg: number | null | undefined): string | null {
  return avg == null ? null : (Math.round(avg * 10) / 10).toFixed(1);
}
