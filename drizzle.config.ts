import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so it does not read .env.local by itself.
// Node 20.12+ can load it directly (no dotenv package needed).
try {
  process.loadEnvFile(".env.local");
} catch {
  // In CI the variables come from the environment instead.
}

// Migrations use the DIRECT (session-mode, port 5432) connection: DDL and
// migration locks need a real session, which transaction pooling cannot give.
// `db:generate` only diffs the schema and writes SQL, so it works without a
// database; `db:migrate` needs the real URL and will fail clearly without it.
const url = process.env.DIRECT_URL ?? "";
if (!url) console.warn("DIRECT_URL is not set: generating SQL only, cannot migrate.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle", // generated SQL migrations, committed to Git
  dbCredentials: { url },
  strict: true, // ask before running a destructive change
  verbose: true,
});
