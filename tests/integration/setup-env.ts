/**
 * Points integration tests at the test database. Loaded before any test module.
 * Refuses to run if DATABASE_URL_TEST is missing, so tests can never touch the dev database.
 */
import "dotenv/config";

const testUrl = process.env.DATABASE_URL_TEST;
if (!testUrl) {
  throw new Error(
    "DATABASE_URL_TEST is not set. Copy .env.example to .env and run `npm run db:up`.",
  );
}
process.env.DATABASE_URL = testUrl;
