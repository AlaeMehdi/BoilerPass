import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { E2E_ADMIN_PASSWORD } from "./constants";

async function query<T>(sql: string, params: unknown[]): Promise<T[]> {
  // Plain pg client: Playwright can't load the ESM-only generated Prisma client.
  const db = new Client({ connectionString: process.env.DATABASE_URL_TEST });
  await db.connect();
  try {
    return (await db.query(sql, params)).rows as T[];
  } finally {
    await db.end();
  }
}

test("a visit is recorded anonymously and shows up in /admin", async ({ page }, testInfo) => {
  // Several pages compile on first visit in the dev server; the default 30 s can run out under load.
  test.setTimeout(90_000);
  const source = `e2e-${testInfo.project.name}-${Date.now()}`;
  await page.goto(`/?utm_source=${source}`);

  await expect
    .poll(
      async () =>
        query<{ path: string; device: string }>(
          'SELECT path, device FROM "AnalyticsEvent" WHERE event = $1 AND source = $2',
          ["page_view", source],
        ),
      { timeout: 15_000 },
    )
    .toEqual([{ path: "/", device: testInfo.project.name === "mobile" ? "mobile" : "desktop" }]);

  // Locked without the password.
  const locked = await page.request.get("/admin/export");
  expect(locked.status()).toBe(401);

  await page.goto("/admin");
  const password = page.getByLabel("Password");
  await expect(password).toBeVisible({ timeout: 30_000 });
  await password.fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong password.")).toBeVisible({ timeout: 15_000 });

  await password.fill(E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Where visitors come from" })).toBeVisible({
    timeout: 15_000,
  });
  await page.getByRole("link", { name: "All time" }).click();
  await expect(page.getByRole("cell", { name: source })).toBeVisible({ timeout: 15_000 });

  // Admin page views are never counted.
  const adminViews = await query('SELECT 1 FROM "AnalyticsEvent" WHERE path LIKE $1', ["/admin%"]);
  expect(adminViews).toEqual([]);

  const csv = await page.request.get("/admin/export");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain("email,signed_up_at,plan,source");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Password")).toBeVisible({ timeout: 15_000 });
});
