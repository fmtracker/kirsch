import { expect, newAccount, play, test } from "./fixtures.ts";

test.use({ locale: "de-DE" });

test("a stat counts up in the reader's format, and a new period blurs it over", async ({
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
  // Keeps every text a number has shown, and whether it was blurred.
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const node = document.querySelectorAll("dl")[1]?.querySelector("dd [aria-hidden]");
      if (node) {
        const blurred = getComputedStyle(node).filter.startsWith("blur");
        seen.push(`${node.textContent}${blurred ? " blurred" : ""}`);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const seen = () => page.evaluate(() => (window as unknown as { seen: string[] }).seen.splice(0));

  await page.goto(`/user/${account.username}`);
  const plays = page.locator("dl").nth(1).locator("dd").first();
  // The number itself is there from the start, so the end of the count is when its copy is gone.
  const counting = plays.locator("[aria-hidden]");
  await plays.scrollIntoViewIfNeeded();
  await expect(counting).toBeVisible();
  await expect(counting).toHaveCount(0);
  await expect(plays).toHaveText("1.234");
  const up = await seen();
  expect(new Set(up).size).toBeGreaterThan(3);
  expect(up.filter((text) => text.includes("blurred"))).toEqual([]);

  await page.getByRole("link", { name: "7 days" }).click();
  await expect(plays).toHaveText("1");
  const down = await seen();
  expect(down.filter((text) => text.includes("blurred")).length).toBeGreaterThan(3);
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
  await page.goto(`/user/${account.username}/report`);
  const total = page.locator("figure", { has: page.getByRole("slider") }).locator("p");
  const counting = total.locator("[aria-hidden]");
  await total.scrollIntoViewIfNeeded();
  await expect(counting).toBeVisible();
  await expect(counting).toHaveCount(0);
  await expect(total).toHaveText("400 plays");

  await total.evaluate((line) => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const text = line.querySelector("[aria-hidden]")?.textContent;
      if (text) seen.push(Number.parseInt(text));
      if (line.isConnected) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(total).toHaveText("100 plays");
  await expect(counting).toHaveCount(0);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen.length).toBeGreaterThan(3);
  expect(seen[0]).toBeGreaterThan(200);
  expect(Math.min(...seen)).toBeGreaterThanOrEqual(100);
});

test("without motion a number is there at once", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  await page.goto(`/user/${account.username}`);
  await expect(page.locator("dl").nth(1).locator("dd").first()).toHaveText("1");
  await expect(page.locator("dl span[aria-hidden]")).toHaveCount(0);
});
