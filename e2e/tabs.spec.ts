import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

test("tabs keep the place on the page, and their mark slides over", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(
    request,
    account,
    Array.from({ length: 30 }, (_, i) => ({
      artist: `Artist ${i}`,
      title: `Track ${i}`,
      ago: 600 + i * 60,
    })),
  );
  await signedIn(page, account);
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
  await page.goto(`/user/${account.username}/library`);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => {
    scrollTo(0, 120);
    const seen: string[] = [];
    Object.assign(globalThis, { seen });
    // oxlint-disable-next-line typescript/unbound-method -- called with its element below
    Element.prototype.animate = new Proxy(Element.prototype.animate, {
      apply(animate, element, args: [Keyframe[]]) {
        seen.push(String(args[0][0]?.transform));
        return Reflect.apply(animate, element, args) as Animation;
      },
    });
  });
  const tabs = page.getByRole("navigation", { name: "Profile" });
  await tabs.getByRole("link", { name: "Top" }).click();
  await expect(page).toHaveURL(/\/top\/artists$/);
  await expect(tabs.getByRole("link", { name: "Top" })).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => scrollY)).toBe(120);
  // To the right of Library, so the mark comes from the left.
  expect(await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen)).toEqual([
    expect.stringMatching(/^translate\(-\d+px, 0px\)$/),
  ]);

  const period = page.getByRole("navigation", { name: "Period" });
  // With the mouse itself, as a locator would scroll the link out from under the header first.
  await period.evaluate((row) => scrollBy(0, row.getBoundingClientRect().top - 200));
  const place = await page.evaluate(() => scrollY);
  expect(place).toBeGreaterThan(0);
  const box = (await period.getByRole("link", { name: "7 days" }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(period.getByRole("link", { name: "7 days" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  expect(await page.evaluate(() => scrollY)).toBe(place);
  expect(await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen.length)).toBe(
    2,
  );

  // Any other link still starts at the top.
  await page.getByRole("main").getByRole("link", { name: "Artist 1", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Artist 1");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
