// Vercel build: apply database migrations, then build the app.
//
// The Neon integration gives the project DATABASE_URL (pooled, used by the app at runtime) and
// DATABASE_URL_UNPOOLED (direct). Migrations need a direct connection, so they use the unpooled URL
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

const migrationUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (migrationUrl) {
  console.log("[vercel-build] Applying database migrations…");
  run("npx", ["prisma", "migrate", "deploy"], { ...process.env, DATABASE_URL: migrationUrl });
} else {
  console.warn(
    "[vercel-build] DATABASE_URL is not set: skipping migrations. Connect a database before collecting signups.",
  );
}

run("npm", ["run", "build"]);
