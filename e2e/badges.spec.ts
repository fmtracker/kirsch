import { expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("badges are earned from plays, and their user chooses which ones show", async ({
  page,
  request,
  browser,
}) => {
  // The worker gets to a new account after its lookups.
  test.setTimeout(180_000);
  const account = await newAccount(request);
  await play(
    request,
    account,
    Array.from({ length: 501 }, (_, i) => ({
      artist: `${account.username} band`,
      title: `Song ${i % 7}`,
      // Several each day, for more than 30 days.
      ago: 3600 + i * 6000,
    })),
  );
  const path = `/v1/users/${account.username}/badges`;
  await expect
    .poll(
      async () => {
        const answer = await send(request, "GET", path, account.token);
        return ((await answer.json()) as { items: unknown[] }).items.length;
      },
      { timeout: 120_000 },
    )
    .toBe(2);

  const visitor = await browser.newContext();
  const other = await visitor.newPage();
  const badges = other.getByRole("list", { name: "Badges" });
  const profile = `http://localhost:4173/user/${account.username}`;
  await other.goto(profile);
  await expect(badges.getByRole("listitem")).toHaveText([
    "30-day streak",
    `500 plays of ${account.username} band`,
  ]);

  const numbers = other.locator("header dl");
  const place = await numbers.boundingBox();

  await signedIn(page, account);
  await page.goto("/settings/emblem");
  await page.waitForLoadState("networkidle").catch(() => {});
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  await page.getByText("Badges you can still earn").click();
  await expect(page.getByText("Reach 10,000, 50,000")).toBeVisible();
  await page.getByRole("checkbox", { name: "30-day streak" }).uncheck();
  await page.getByRole("button", { name: "Save badges" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your badges are saved" })).toBeVisible();
  await expect(page.getByText("1 of 3 chosen")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "500 plays of" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "30-day streak" })).not.toBeChecked();
  await other.reload();
  await expect(badges.getByRole("listitem")).toHaveText([/500 plays of/]);

  await page.getByRole("checkbox", { name: "500 plays of" }).uncheck();
  await page.getByRole("button", { name: "Save badges" }).click();
  await expect(async () => {
    await other.reload();
    await expect(other.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(badges).toHaveCount(0);
  }).toPass();
  // Badges do not move what stands beside the name.
  expect(await numbers.boundingBox()).toEqual(place);
  await visitor.close();
});
