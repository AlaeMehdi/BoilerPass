// Vercel build: apply database migrations, then build the app.
//
// The Neon integration gives the project DATABASE_URL (pooled, used by the app at runtime) and
// DATABASE_URL_UNPOOLED (direct), possibly with a custom prefix such as BOILERPASS_. Migrations need a direct connection, so they use the unpooled URL
// when it exists. With no database connected yet, migrations are skipped (with a warning) so the
// page can still deploy; the waitlist will not work until a database is connected.
import { spawnSync } from "node:child_process";

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env,
    shell: process.platform === "win32",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Same names as src/server/database-url.ts: the integration may prefix them (here "BOILERPASS_").
const env = process.env;
const migrationUrl = [
  "DATABASE_URL_UNPOOLED",
  "BOILERPASS_DATABASE_URL_UNPOOLED",
  "BOILERPASS_POSTGRES_URL_NON_POOLING",
  "DATABASE_URL",
  "BOILERPASS_DATABASE_URL",
  "BOILERPASS_POSTGRES_PRISMA_URL",
]
  .map((name) => env[name]?.trim())
  .find(Boolean);

if (migrationUrl) {
  console.log("[vercel-build] Applying database migrations…");
  run("npx", ["prisma", "migrate", "deploy"], { ...process.env, DATABASE_URL: migrationUrl });
} else {
  console.warn(
    "[vercel-build] DATABASE_URL is not set: skipping migrations. Connect a database before collecting signups.",
  );
}

run("npm", ["run", "build"]);
