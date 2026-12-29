import type { Page } from "@playwright/test";
import { expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

/** Which part of the accent on the profile is the strongest. */
const strongest = (page: Page) =>
  page
    .getByRole("navigation", { name: "Profile" })
    .getByRole("link", { name: "Overview" })
    .evaluate((link) => {
      const parts = getComputedStyle(link)
        .color.match(/[\d.]+/g)!
        .map(Number);
      const name = ["red", "green", "blue"][parts.indexOf(Math.max(...parts.slice(0, 3)))];
      return `${name}`;
    });

test("a profile takes its colours from what plays, or from the week", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Portishead", title: "Roads", album: "Dummy", ago: 7200 },
    { artist: "Portishead", title: "Sour Times", album: "Dummy", ago: 7600 },
  ]);
  await signedIn(page, account);

  // Every cover is one colour, which the test decides: red, and green for what plays next.
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  const picture = (color: string) =>
    page.evaluate(async (fill) => {
      const canvas = new OffscreenCanvas(96, 96);
      const draw = canvas.getContext("2d")!;
      draw.fillStyle = fill;
      draw.fillRect(0, 0, 96, 96);
      return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
    }, color);
  const [red, green] = [await picture("#e03020"), await picture("#20c040")];
  let first: string | null = null;
  await page.route(/\/art\/(albums|covers)\//, (route) => {
    const at = new URL(route.request().url()).pathname;
    first ??= at;
    return route.fulfill({
      contentType: "image/png",
      body: Buffer.from(at === first ? red : green),
    });
  });

  const save = async (choice: string) => {
    await page.goto("/settings/profile");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.getByText(choice, { exact: true }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
    await page.goto(`/user/${account.username}`);
  };
  await save("From what you play");
  await expect.poll(() => strongest(page)).toBe("red");
  const site = () =>
    page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--color-accent").trim());
  expect(await site()).toBe("#58bfff");

  // The next song changes the page while it is open.
  await send(request, "PUT", "/v1/now-playing", account.token, {
    artist: "Burial",
    title: "Archangel",
    album: "Untrue",
  });
  await expect(page.getByTestId("now-playing")).toContainText("Archangel");
  await expect.poll(() => strongest(page)).toBe("green");

  // The week does not follow it: Dummy was played most.
  await save("From your week");
  await expect(page.getByTestId("now-playing")).toContainText("Archangel");
  await expect.poll(() => strongest(page)).toBe("red");

  await save("Default");
  await expect.poll(() => strongest(page)).toBe("blue");
});
