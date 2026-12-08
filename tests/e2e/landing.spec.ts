import { expect, test } from "@playwright/test";
import { Client } from "pg";

// Runs against fixture questions (tests/fixtures/question-bank): option "Right answer N" is correct.

test.describe("eligibility checklist", () => {
  test("summarises progress and shows pending NJDOL items", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("#eligibility");
    await expect(section.getByText("0 of 6 checked")).toBeVisible();
    await expect(section.getByText("Waiting for NJDOL confirmation")).toBeVisible();
    await expect(section.getByText(/no official count is published/)).toBeVisible();

    const boxes = section.getByRole("checkbox");
    for (let i = 0; i < 6; i++) await boxes.nth(i).check();
    await expect(section.getByText("6 of 6 checked")).toBeVisible();
    await expect(section.getByText(/appear to meet the published requirements/)).toBeVisible();
  });
});

test.describe("free sample quiz", () => {
  test("answer 10 questions, see the score and explanations", async ({ page }) => {
    await page.goto("/");
    const quiz = page.locator("#quiz");
    await quiz.getByRole("button", { name: "Start the quiz" }).click();

    for (let i = 0; i < 10; i++) {
      await expect(quiz.getByText(`Question ${i + 1} of 10`)).toBeVisible();
      // Answer the first 7 correctly and the last 3 wrongly.
      // Label text includes the letter badge (e.g. "BRight answer 3"), so don't anchor at the start.
      const option = i < 7 ? /Right answer \d+$/ : /Wrong answer A\d+$/;
      await quiz.locator("label").filter({ hasText: option }).click();
      if (i < 9) await quiz.getByRole("button", { name: "Next" }).click();
    }
    await quiz.getByRole("button", { name: "See my results" }).click();

    await expect(quiz.getByTestId("quiz-score")).toHaveText("7 / 10");
    await expect(quiz.getByText("Review your answers")).toBeVisible();
    await expect(quiz.getByText(/Fixture explanation \d+/).first()).toBeVisible();
    await expect(quiz.getByText(/Sources: N\.J\.A\.C\. 12:90/).first()).toBeVisible();
    // Fixtures are reviewed, so no draft banner.
    await expect(quiz.getByText("Development preview")).toHaveCount(0);
  });

  test("results cannot be requested before every question is answered", async ({ page }) => {
    await page.goto("/");
    const quiz = page.locator("#quiz");
    await quiz.getByRole("button", { name: "Start the quiz" }).click();
    await expect(quiz.getByRole("button", { name: "Next" })).toBeDisabled();
  });
});

test.describe("pricing", () => {
  test("shows planned prices and no buy buttons while pre-sale settings are missing", async ({
    page,
  }) => {
    await page.goto("/");
    const pricing = page.locator("#pricing");
    await expect(pricing.getByText("$29")).toBeVisible();
    await expect(pricing.getByText("$49")).toBeVisible();
    await expect(pricing.getByText("90 days of access")).toBeVisible();
    await expect(pricing.getByRole("link", { name: "Pre-order on Gumroad" })).toHaveCount(0);
    await expect(pricing.getByRole("link", { name: "Notify me when pre-orders open" })).toHaveCount(
      2,
    );
  });
});

test.describe("launch list", () => {
  test("rejects a sign-up without consent", async ({ page }) => {
    await page.goto("/");
    const form = page.locator("#waitlist");
    await form.getByLabel("Email address").fill("no-consent@example.com");
    await form.getByRole("button", { name: "Join the list" }).click();
    await expect(form.getByText("Please tick the box so we can email you.")).toBeVisible({
      timeout: 15_000,
    });
  });

  test("stores a sign-up in the database with the plan clicked", async ({ page }, testInfo) => {
    const email = `e2e-${testInfo.project.name}-${Date.now()}@example.com`;
    await page.goto("/");
    await page
      .locator("#pricing")
      .getByRole("link", { name: "Notify me when pre-orders open" })
      .last()
      .click();
    const form = page.locator("#waitlist");
    await form.getByLabel("Email address").fill(email);
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Join the list" }).click();
    await expect(form.getByTestId("waitlist-success")).toBeVisible({ timeout: 15_000 });

    // Plain pg client: Playwright can't load the ESM-only generated Prisma client.
    const db = new Client({ connectionString: process.env.DATABASE_URL_TEST });
    await db.connect();
    try {
      const { rows } = await db.query(
        'SELECT consent, "planInterest" FROM "Lead" WHERE email = $1',
        [email],
      );
      expect(rows).toEqual([{ consent: true, planInterest: "full-prep" }]);
    } finally {
      await db.end();
    }
  });
});

test("privacy notice is reachable from the footer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy notice" }).click();
  // The dev server compiles /privacy on first visit, which can take a while on slow machines.
  await expect(page).toHaveURL(/\/privacy$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Privacy notice" })).toBeVisible({
    timeout: 15_000,
  });
});
