import { expect, test } from "@playwright/test";

test("home page names the license and says it is unofficial", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Black Seal Low Pressure");
  await expect(page.getByText("not official exam questions", { exact: false })).toBeVisible();
});
