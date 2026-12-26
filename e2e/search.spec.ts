import { expect, test } from "./fixtures.ts";

test("quick search works with the keyboard alone", async ({ page }) => {
  await page.goto("/charts");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("/");
  const box = page.getByRole("combobox", { name: "Search fmtracker" });
  await expect(box).toBeFocused();
  await page.keyboard.type("portishead");
  await expect(page.getByRole("option").first()).toContainText("Portishead");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/artist\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Portishead" })).toBeVisible();
});
