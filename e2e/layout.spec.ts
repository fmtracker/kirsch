import type { Page } from "@playwright/test";
import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

const blocksOf = (page: Page) =>
  page.getByRole("list", { name: "Blocks of your profile" }).getByRole("listitem");
/** Opens a block of the editor, which shows what can be done with it. */
const open = (page: Page, name: string) =>
  blocksOf(page).getByRole("button", { name, expanded: false }).click();
const headings = (page: Page) => page.locator(".arrangement h2:not(dialog h2)");

test("a profile is put together from blocks, and goes back to the standard one", async ({
  page,
  request,
  isMobile,
}) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Portishead", title: "Roads", album: "Dummy", ago: 7200 },
  ]);
  await signedIn(page, account);
  const profile = `/user/${account.username}`;
  await page.goto(profile);
  await expect(headings(page)).toHaveText([
    "Last plays",
    "Shouts",
    "Top artists",
    "Top albums",
    "Top tracks",
    "Listening clock",
  ]);

  await page.goto("/settings/layout");
  await page.waitForLoadState("networkidle").catch(() => {});
  const blocks = blocksOf(page);
  await expect(blocks).toHaveCount(10);
  for (const name of [
    "Song of my life",
    "Shelf",
    "Eras",
    "In numbers",
    "Top artists",
    "Top albums",
    "Listening clock",
  ]) {
    await open(page, name);
    await page.getByRole("button", { name: `Remove ${name}` }).click();
  }
  await page.getByRole("button", { name: "Weekdays" }).click();
  // Last plays, Shouts, Top tracks, Weekdays: to Weekdays, Last plays, Shouts, Top tracks.
  const earlier = page.getByRole("button", { name: "Move Weekdays earlier" });
  for (let i = 0; i < 3; i++) await earlier.press("Enter");
  await expect(page.getByRole("button", { name: "Move Weekdays later" })).toBeFocused();
  const dragged = blocks.filter({ hasText: "Top tracks" });
  const target = blocks.filter({ hasText: "Last plays" });
  // It lands at the side of the block that it is dropped on.
  const { width, height } = (await target.boundingBox())!;
  await dragged.dragTo(target, { targetPosition: { x: width - 8, y: height - 8 } });
  await expect(blocks).toHaveText([/Weekdays/, /Last plays/, /Top tracks/, /Shouts/]);
  await dragged.dragTo(target, { targetPosition: { x: 8, y: 8 } });
  await expect(blocks).toHaveText([/Weekdays/, /Top tracks/, /Last plays/, /Shouts/]);
  await page
    .getByRole("group", { name: "Width of Weekdays" })
    .getByRole("button", { name: "Two fifths of a row" })
    .click();
  // The editor has the rows of the profile.
  const [one, two] = await Promise.all([0, 1].map((n) => blocks.nth(n).boundingBox()));
  expect(one!.y === two!.y).toBe(page.viewportSize()!.width >= 1024);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);

  await page.goto(profile);
  await expect(headings(page)).toHaveText(["Weekdays", "Top tracks", "Last plays", "Shouts"]);
  // The choice of the period stands above the first block it counts for.
  await expect(page.locator(".arrangement > div").first().getByLabel("Period")).toBeVisible();
  const wide = page.viewportSize()!.width >= 1024;
  const [first, second] = await Promise.all(
    [0, 1].map((n) => page.locator(".arrangement > div").nth(n).boundingBox()),
  );
  // Two fifths and half fit in one row.
  expect(first!.y === second!.y, `phone: ${isMobile}`).toBe(wide);

  await page.goto("/settings/layout");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "Back to the standard layout" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  await page.goto(profile);
  await expect(headings(page)).toHaveCount(6);
});

test("a block only its user sees is marked for them and gone for everyone else", async ({
  page,
  request,
  browser,
}) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Portishead", title: "Roads", album: "Dummy", ago: 7200 },
  ]);
  await signedIn(page, account);
  const profile = `/user/${account.username}`;

  await page.goto("/settings/layout");
  await page.waitForLoadState("networkidle").catch(() => {});
  for (const name of ["Shouts", "In numbers"]) {
    await open(page, name);
    const eye = page.getByRole("button", { name: `Only you see ${name}` });
    await eye.click();
    await expect(eye).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  // It is still so after a reload.
  await page.reload();
  await page.waitForLoadState("networkidle").catch(() => {});
  await open(page, "Shouts");
  await expect(page.getByRole("button", { name: "Only you see Shouts" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.screenshot({ path: `/tmp/eye-${test.info().project.name}.png`, fullPage: true });

  await page.goto(profile);
  await expect(headings(page).filter({ hasText: "Shouts" })).toContainText("Only you see this");
  await expect(page.getByText("Only you see this")).toHaveCount(2);
  await page.screenshot({ path: `/tmp/mine-${test.info().project.name}.png`, fullPage: true });

  const visitor = await browser.newContext();
  const other = await visitor.newPage();
  await other.goto(new URL(profile, page.url()).href);
  await expect(headings(other).filter({ hasText: "Last plays" })).toBeVisible();
  await expect(headings(other).filter({ hasText: "Shouts" })).toHaveCount(0);
  await expect(other.getByText("Longest streak")).toHaveCount(0);
  await expect(other.getByText("Only you see this")).toHaveCount(0);
  await visitor.close();
});
