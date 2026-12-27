import type { Page } from "@playwright/test";
import { expect, newAccount, play, test } from "./fixtures.ts";

declare global {
  interface Window {
    lines: number[];
    blurred: boolean;
  }
}

test.use({ locale: "de-DE" });

/**
 * Keeps which line of its strip the first rolling digit showed in every frame, and whether it was
 * ever blurred. Returns what waits for a roll to end and takes its lines.
 */
async function watchRolls(page: Page, number: string) {
  await page.addInitScript((selector) => {
    window.lines = [];
    window.blurred = false;
    const look = () => {
      const strip = document.querySelector(`${selector} [aria-hidden]`);
      if (strip) {
        const [, y = "0"] = getComputedStyle(strip).translate.split(" ");
        window.lines.push((Number.parseFloat(y) / -100) * 11);
        const { filter } = getComputedStyle(strip.parentElement!.parentElement!);
        window.blurred ||= Number.parseFloat(filter.replace("blur(", "")) > 0;
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, number);
  return async () => {
    await page.waitForFunction(() => window.lines.length > 3);
    await expect(page.locator(`${number} [aria-hidden]`)).toHaveCount(0);
    expect(await page.evaluate(() => window.blurred)).toBe(true);
    return page.evaluate(() => {
      window.blurred = false;
      return window.lines.splice(0);
    });
  };
}

test("the digits of a stat roll up to their number, and down to a smaller one", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const old = Array.from({ length: 1000 }, (_, i) => ({
    artist: "Burial",
    title: "Archangel",
    ago: 20 * 86_400 + i * 60,
  }));
  await play(request, account, old);
  await play(request, account, [
    ...old.map((track) => ({ ...track, ago: track.ago + 86_400 })).slice(0, 233),
    { artist: "Burial", title: "Near Dark", ago: 3600 },
  ]);
  const rolled = await watchRolls(page, "dl.grid > :first-child > dd:nth-child(2)");

  await page.goto(`/user/${account.username}`);
  const plays = page.locator("dl").nth(1).locator("dd").first();
  await plays.scrollIntoViewIfNeeded();
  const up = await rolled();
  expect(up).toEqual(up.toSorted((a, b) => a - b));
  await expect(plays).toHaveText("1.234");

  await page.getByRole("link", { name: "7 days" }).click();
  const down = await rolled();
  expect(down).toEqual(down.toSorted((a, b) => b - a));
  await expect(plays).toHaveText("1");
});

test("charts of the report go from the old number to the new one", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [
    ...Array.from({ length: 300 }, (_, i) => ({
      artist: "Burial",
      title: "Archangel",
      ago: 20 * 86_400 + i * 60,
    })),
    ...Array.from({ length: 100 }, (_, i) => ({
      artist: "Burial",
      title: "Near Dark",
      ago: 3600 + i * 60,
    })),
  ]);
  const rolled = await watchRolls(page, "figure:has([role=slider]) p");
  await page.goto(`/user/${account.username}/report`);
  const total = page.locator("figure", { has: page.getByRole("slider") }).locator("p");
  await total.scrollIntoViewIfNeeded();
  await rolled();
  await expect(total).toHaveText("400 plays");

  await page.getByRole("link", { name: "7 days" }).click();
  await rolled();
  await expect(total).toHaveText("100 plays");
});

test("without motion a number is there at once", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  await page.goto(`/user/${account.username}`);
  await expect(page.locator("dl").nth(1).locator("dd").first()).toHaveText("1");
  await expect(page.locator("dl span[aria-hidden]")).toHaveCount(0);
});
