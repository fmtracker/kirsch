import { expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("a shared profile and Wrapped have a picture, a private one has none", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 60 }]);
  const profile = `/user/${account.username}`;
  const year = new Date(Date.now() - 60_000).getUTCFullYear();

  for (const path of [profile, `${profile}/wrapped/${year}`]) {
    await page.goto(path);
    const address = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(address).toBe(`http://localhost:4173${path}/preview.png`);
    const picture = await page.request.get(address!);
    expect(picture.headers()["content-type"]).toBe("image/png");
    const png = await picture.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  }

  await send(request, "PATCH", "/v1/me", account.token, { is_private: true });
  await signedIn(page, account);
  await page.goto(profile);
  // Not even for the owner: what is drawn once is kept for everyone.
  expect((await page.request.get(`${profile}/preview.png`)).status()).toBe(404);
});

test("two people are compared", async ({ page, request }) => {
  const [one, other] = [await newAccount(request), await newAccount(request)];
  await play(request, one, [
    { artist: "Burial", title: "Archangel", ago: 60 },
    { artist: "Burial", title: "Near Dark", ago: 600 },
    { artist: "Slowdive", title: "Alison", ago: 1200 },
  ]);
  await play(request, other, [
    { artist: "Burial", title: "Archangel", ago: 60 },
    { artist: "Talk Talk", title: "Eden", ago: 600 },
  ]);

  await page.goto(`/user/${one.username}`);
  await page.getByRole("link", { name: "Compare with someone" }).click();
  await page.getByLabel("Username").fill("nobody_has_this_name");
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByText("There is no public profile called")).toBeVisible();
  await page.getByLabel("Username").fill(one.username.toUpperCase());
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByText("That is the same person")).toBeVisible();
  await page.getByLabel("Username").fill(other.username);
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByRole("heading", { name: "1 artist in common" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Burial" })).toContainText(
    `${one.username}: 2`,
  );
  await expect(page.getByRole("heading", { name: `Only on ${one.username}'s list` })).toBeVisible();

  await signedIn(page, one);
  await page.goto(`/user/${other.username}`);
  await page.getByRole("link", { name: "Compare with you" }).click();
  await expect(page.getByRole("heading", { name: "1 artist in common" })).toBeVisible();
});
