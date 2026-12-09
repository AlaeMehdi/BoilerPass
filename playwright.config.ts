import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { E2E_ADMIN_PASSWORD } from "./tests/e2e/constants";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;
const testDatabaseUrl = process.env.DATABASE_URL_TEST;
if (!testDatabaseUrl) throw new Error("DATABASE_URL_TEST is not set (see .env.example)");

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // CI tests the production build; locally the dev server is faster.
    command: process.env.CI
      ? `npm run build && npm run start -- --port ${PORT}`
      : `npm run dev -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 240_000,
    // The app under test uses the test database and fake fixture questions, never dev data or drafts.
    env: {
      DATABASE_URL: testDatabaseUrl,
      QUESTION_BANK_DIR: "tests/fixtures/question-bank",
      SHOW_UNREVIEWED_QUESTIONS: "false",
      // Test-only value for the /admin end-to-end test; production uses its own ADMIN_PASSWORD.
      ADMIN_PASSWORD: E2E_ADMIN_PASSWORD,
    },
  },
});
