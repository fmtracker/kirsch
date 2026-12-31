import type { Page } from "@playwright/test";
import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

const box = (page: Page) => page.getByRole("combobox", { name: "Search fmtracker" });
const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

test("quick search opens the best match with the keyboard alone, and remembers it", async ({
  page,
}) => {
  await page.goto("/charts");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("/");
  await expect(box(page)).toBeFocused();
  await expect(group(page, "Recent")).toHaveCount(0);
  await page.keyboard.type("portishead");
  const first = page.getByRole("option").first();
  await expect(first).toContainText("Portishead");
  await expect(first).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/artist\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Portishead" })).toBeVisible();

  await page.keyboard.press("Control+k");
  await box(page).fill("");
  await expect(group(page, "Recent").getByRole("option")).toHaveText([/Portishead/]);
  await page.getByRole("button", { name: "Clear recent" }).click();
  await expect(group(page, "Recent")).toHaveCount(0);
  // The other way around, the last one is first.
  await box(page).fill("portishead");
  await expect(page.getByRole("option").first()).toContainText("Portishead");
  await box(page).press("ArrowUp");
  await box(page).press("Enter");
  await expect(page).toHaveURL(/\/search\?q=portishead$/);
});

test("quick search finds a track by its artist and title, and pages by what they are for", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const band = `${account.username} band`;
  await play(request, account, [{ artist: band, title: "Night Bus", ago: 7200 }]);
  await signedIn(page, account);
  await page.goto("/charts");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("banner").getByRole("link", { name: "Search" }).click();
  await expect(group(page, "Go to").getByRole("option").first()).toContainText("Your profile");

  await box(page).fill(`${band} night bus`);
  await expect(group(page, "Tracks").getByRole("option")).toHaveText([/Night Bus/]);

  await box(page).fill("password");
  await expect(group(page, "Pages").getByRole("option")).toHaveText([/Account/]);
  // A typo still gets there, and a guess never comes before a page that was meant.
  await box(page).fill("portishaed");
  await expect(group(page, "Similar artists").getByRole("option").first()).toContainText(
    "Portishead",
  );
  await expect(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  await box(page).fill("zzzqqq");
  await expect(page.getByRole("status").filter({ hasText: "Nothing found" })).toBeVisible();
  // Before the answer is here, Enter searches for what was typed.
  await box(page).fill("portishead");
  await box(page).press("Enter");
  await expect(page).toHaveURL(/\/search\?q=portishead$/);
});

test("quick search opens and takes letters before the scripts are here", async ({ page }) => {
  const scripts = Promise.withResolvers<void>();
  await page.route(/\.js$/, async (route) => {
    await scripts.promise;
    await route.continue();
  });
  await page.goto("/charts", { waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("/");
  await page.keyboard.type("portis");
  await expect(box(page)).toHaveValue("portis");

  scripts.resolve();
  await expect(page.getByRole("option").first()).toContainText("Portishead");
  await page.keyboard.type("head");
  await expect(box(page)).toHaveValue("portishead");
});
