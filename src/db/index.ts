/**
 * Database client for the running app (Server Components, Server Actions,
 * Route Handlers). Never imported by Client Components: "server-only" makes
 * the build fail if that ever happens, so the connection string cannot leak
 * into a browser bundle.
 */
import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
}

// Connection pooling (M4.1):
// DATABASE_URL points at Supabase's pooler (Supavisor) in transaction mode on
// port 6543. Serverless functions start and stop constantly; without a pooler
// each instance would open its own Postgres connections and quickly exhaust
// the database's limit. The pooler shares a small set of real connections.
// - prepare: false  -> transaction-mode pooling cannot keep prepared
//   statements between transactions, so they must be off.
// - max: 10         -> these are cheap connections to the pooler, not to
//   Postgres itself. It must be at least the number of cached queries a page
//   runs in parallel: a "use cache" function may not wait in the client's
//   queue for a connection held by another cache entry (Next.js reports
//   "awaiting a promise created outside it"). Pages run up to ~5 at once.
const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

const client =
  globalForDb.pgClient ??
  postgres(databaseUrl, {
    prepare: false,
    max: 10,
    idle_timeout: 20,
  });

// In development, hot reload re-runs this file; reuse one client instead of
// opening a new pool on every save.
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });
export { schema };
