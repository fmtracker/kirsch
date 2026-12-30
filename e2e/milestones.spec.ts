import { expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("milestones have a picture each, and a private profile keeps them", async ({
  page,
  request,
  browser,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  const path = `/user/${account.username}/milestones`;
  await page.goto(path);
  await expect(
    page.getByRole("heading", { name: "The first play is still to come" }),
  ).toBeVisible();

  await play(
    request,
    account,
    Array.from({ length: 120 }, (_, i) => ({
      artist: "Portishead",
      title: `Song ${120 - i}`,
      album: "Dummy",
      ago: 600 * (i + 1),
    })),
  );
  await page.goto(`/user/${account.username}`);
  await page
    .getByRole("navigation", { name: "Profile" })
    .getByRole("link", { name: "Milestones" })
    .click();
  await expect(page.getByText("120 so far, 380 plays to go")).toBeVisible();
  const list = page.getByRole("list", { name: "Milestones" }).getByRole("listitem");
  await expect(list).toHaveText([/Song 100/, /Song 1\D/]);
  const picture = page.getByRole("img", { name: "100 plays, reached with Song 100 by Portishead" });
  await picture.scrollIntoViewIfNeeded();
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(540);

  const whole = await page.request.get(`${path}/100/image.png`);
  expect(whole.headers()["content-type"]).toBe("image/png");
  expect((await page.request.get(`${path}/500/image.png`)).status()).toBe(404);

  const visitor = await browser.newContext();
  const image = `http://localhost:4173${path}/100/image.png`;
  expect((await visitor.request.get(image)).status()).toBe(200);
  await send(request, "PATCH", "/v1/me", account.token, { is_private: true });
  expect((await visitor.request.get(image)).status()).toBe(404);
  expect((await page.request.get(`${path}/100/image.png`)).status()).toBe(200);
  await visitor.close();
});
