import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

test("the taste someone shares with a visitor is a meter that leads to the comparison", async ({
  page,
  request,
}) => {
  const [owner, visitor] = [await newAccount(request), await newAccount(request)];
  const plays = Array.from({ length: 60 }, (_, i) => ({
    artist: `Taste band ${i % 12}`,
    title: `Song ${i}`,
    ago: 600 * (i + 1),
  }));
  await play(request, owner, plays);
  await play(request, visitor, plays);
  await signedIn(page, visitor);
  await page.goto(`/user/${owner.username}`);
  const meter = page.getByRole("link", { name: "100% taste match with you" });
  await meter.click();
  await expect(page).toHaveURL(new RegExp(`/user/${owner.username}/compare$`));
  await expect(page.getByRole("heading", { name: "12 artists in common" })).toBeVisible();

  // Nobody matches with themselves.
  await page.goto(`/user/${visitor.username}`);
  await expect(page.getByRole("link", { name: "Compare with someone" })).toBeVisible();
  await expect(page.getByText("taste match")).toHaveCount(0);
});
