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
// - max: small      -> each app instance needs only a few client connections.
const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

const client =
  globalForDb.pgClient ??
  postgres(databaseUrl, {
    prepare: false,
    max: process.env.NODE_ENV === "production" ? 5 : 3,
    idle_timeout: 20,
  });

// In development, hot reload re-runs this file; reuse one client instead of
// opening a new pool on every save.
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });
export { schema };
