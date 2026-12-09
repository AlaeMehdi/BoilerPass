/**
 * Finds the database connection strings. The Vercel Neon integration can add a custom prefix to its
 * variables (this project's integration uses "BOILERPASS_"), so both the plain and prefixed names work.
 * Keep in step with scripts/vercel-build.mjs.
 */

type Env = Record<string, string | undefined>;

const first = (env: Env, names: string[]) =>
  names.map((n) => env[n]?.trim()).find((v): v is string => !!v);

/** Pooled URL for the app at runtime. */
export function databaseUrl(env: Env = process.env): string | undefined {
  return first(env, ["DATABASE_URL", "BOILERPASS_DATABASE_URL", "BOILERPASS_POSTGRES_PRISMA_URL"]);
}

/** Direct (unpooled) URL for migrations, falling back to the pooled one. */
export function migrationDatabaseUrl(env: Env = process.env): string | undefined {
  return (
    first(env, [
      "DATABASE_URL_UNPOOLED",
      "BOILERPASS_DATABASE_URL_UNPOOLED",
      "BOILERPASS_POSTGRES_URL_NON_POOLING",
    ]) ?? databaseUrl(env)
  );
}
