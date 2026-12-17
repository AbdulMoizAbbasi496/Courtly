/**
 * Parses a URL segment into a database id (a positive whole number).
 * Returns null for anything else ("abc", "1.5", "-3", "007x", "0"), so pages
 * can call notFound() before touching the database.
 */
export function parseId(value: string): number | null {
  if (!/^[1-9]\d{0,15}$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}
