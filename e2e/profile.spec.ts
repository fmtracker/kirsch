import { expect, login, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("now playing follows an open profile, and keeps what was played last", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Portishead", title: "Roads", ago: 4000 }]);
  await page.goto(`/user/${account.username}`);
  const panel = page.getByTestId("now-playing");
  const moving = () =>
    panel
      .locator(".visualizer > *")
      .first()
      .evaluate((bar) => getComputedStyle(bar).animationPlayState);
  await expect(panel).toContainText("Last played");
  await expect(panel).toContainText("Roads");
  expect(await moving()).toBe("paused");
  await page.waitForLoadState("networkidle").catch(() => {});

  await send(request, "PUT", "/v1/now-playing", account.token, {
    artist: "Björk",
    title: "Hunter",
    client: "e2e",
  });
  await expect(panel).toContainText("Listening now with e2e", { timeout: 3000 });
  expect(await moving()).toBe("running");

  // It has not counted as a play, and still is what played last.
  await send(request, "DELETE", "/v1/now-playing", account.token);
  await expect(panel).toContainText("Last played with e2e");
  await page.waitForLoadState("networkidle").catch(() => {});
  await expect(panel).toContainText("Hunter");
  expect(await moving()).toBe("paused");
});

test("now playing takes the colour of the cover", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Portishead", title: "Roads", ago: 4000 }]);
  await page.goto("/login");
  const cover = async (fill: string) =>
    Buffer.from(
      await page.evaluate(async (color) => {
        const canvas = new OffscreenCanvas(56, 56);
        const draw = canvas.getContext("2d")!;
        draw.fillStyle = color;
        draw.fillRect(0, 0, 56, 56);
        return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
      }, fill),
    );
  const covers = [await cover("#e03020"), await cover("#20c040")];
  let shown = 0;
  await page.route(/\/art\/(albums|artists)\/\d+\?size=small/, (route) =>
    route.fulfill({ body: covers[shown]!, contentType: "image/png" }),
  );
  const listen = (artist: string) =>
    send(request, "PUT", "/v1/now-playing", account.token, { artist, title: "Hunter" });
  await listen("Björk");
  await page.goto(`/user/${account.username}`);
  await page.waitForLoadState("networkidle").catch(() => {});

  const panel = page.getByTestId("now-playing");
  const color = () =>
    panel.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--ambient").match(/\d+/g)!.map(Number),
    );
  const strongest = async () => {
    const parts = await color();
    return parts.indexOf(Math.max(...parts));
  };
  await expect.poll(strongest).toBe(0);
  shown = 1;
  await listen("Autechre");
  await expect(panel).toContainText("Autechre");
  await expect.poll(strongest).toBe(1);
});

test("a loved track shows so in each of its plays", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Burial", title: "Archangel", ago: 600 },
    { artist: "Burial", title: "Archangel", ago: 1200 },
    { artist: "Burial", title: "Near Dark", ago: 1800 },
  ]);
  await signedIn(page, account);
  await page.goto(`/user/${account.username}/library`);
  const love = page.getByRole("button", { name: "Love Archangel" });
  const other = page.getByRole("button", { name: "Love Near Dark" });
  await expect(love).toHaveCount(2);

  await love.first().click();
  for (const button of await love.all())
    await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(other).toHaveAttribute("aria-pressed", "false");

  // What the server refuses goes back in all of them.
  await page.route("**/api/loves/**", (route) => route.fulfill({ status: 503, json: {} }));
  await love.last().click();
  await expect(page.getByText("Could not reach the site")).toBeVisible();
  for (const button of await love.all())
    await expect(button).toHaveAttribute("aria-pressed", "true");
});

test("love stays, a play can be edited and deleted", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Burial", title: "Archangel", ago: 600 },
    { artist: "Burial", title: "Near Dark", ago: 1200 },
  ]);
  await signedIn(page, account);
  await page.goto(`/user/${account.username}/library`);

  const love = page.getByRole("button", { name: "Love Archangel" });
  const stored = page.waitForResponse((response) => response.url().includes("/api/loves/"));
  await love.click();
  expect((await stored).status()).toBe(204);
  await page.reload();
  await expect(love).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Change this play of Near Dark" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  const editor = page.getByRole("dialog", { name: "Edit this play" });
  await editor.getByLabel("Track").fill("Ghost Hardware");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("link", { name: "Ghost Hardware" })).toBeVisible();

  await page.getByRole("button", { name: "Change this play of Ghost Hardware" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Delete this play?" })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByRole("link", { name: "Ghost Hardware" })).toHaveCount(0);
  await expect(page.getByRole("listitem").getByRole("link", { name: "Archangel" })).toBeVisible();
});

test("the period changes the numbers, and going back brings the old ones", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Burial", title: "Archangel", ago: 3600 },
    { artist: "Burial", title: "Near Dark", ago: 20 * 86_400 },
  ]);
  await page.goto(`/user/${account.username}`);
  // The number under the label "Plays" of the period, not of the whole profile.
  const plays = page.locator("dl").nth(1).locator("dd").first();
  await expect(plays).toHaveText("2");
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page).toHaveURL(/period=7d/);
  await expect(plays).toHaveText("1");
  await page.goBack();
  await expect(plays).toHaveText("2");
});

test("a private profile is missing to everyone but its owner", async ({ page, request }) => {
  const visitor = await page.goto("/user/pia");
  expect(visitor?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();

  await signedIn(page, await login(request, "ada"));
  expect((await page.goto("/user/pia"))?.status()).toBe(404);

  await page.context().clearCookies();
  await signedIn(page, await login(request, "pia"));
  expect((await page.goto("/user/pia"))?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "pia" })).toBeVisible();
});

test("a page with 50 covers shows every one", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(
    request,
    account,
    Array.from({ length: 50 }, (_, i) => ({
      artist: `Cover Artist ${i}`,
      title: "Song",
      album: `Cover Album ${i}`,
      ago: 600 + i * 300,
    })),
  );
  await page.goto(`/user/${account.username}/top/albums?period=all`);
  const images = page.locator("main ol img");
  await expect(images).toHaveCount(50);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
      .toBeGreaterThan(0);
  }
});

test("the report can switch between days and months without a reload", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto(`/user/${account.username}/report`);
  const chart = page.getByRole("slider", { name: /^Plays by (day|month)$/ });
  await expect(chart).toHaveAccessibleName("Plays by day");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("link", { name: "All time" }).click();
  await expect(chart).toHaveAccessibleName("Plays by month");
  await page.getByRole("link", { name: "30 days" }).click();
  await expect(chart).toHaveAccessibleName("Plays by day");
  expect(errors).toEqual([]);
});

test("the tracks someone played of an artist are a list of their own", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const artist = `Artist ${account.username}`;
  await play(request, account, [
    { artist, title: "Archangel", album: "Untrue", ago: 3600 },
    { artist, title: "Near Dark", album: "Untrue", ago: 7200 },
    { artist, title: "Near Dark", album: "Untrue", ago: 90_000 },
    { artist: "Portishead", title: "Roads", ago: 10_800 },
  ]);
  // Anyone may ask.
  await page.goto(`/user/${account.username}/top/artists`);
  await page.getByRole("link", { name: `3 plays of ${artist}, by track` }).click();
  await expect(page.getByText(`Only tracks by ${artist}.`)).toBeVisible();
  // The same days, so that the numbers agree.
  await expect(page).toHaveURL(/period=30d/);
  await expect(page.locator("main ol > li")).toHaveCount(2);
  await expect(page.locator("main ol > li").first()).toContainText("Near Dark");
  await expect(page.locator("main ol > li img")).toHaveCount(2);

  await signedIn(page, account);
  await page.getByRole("link", { name: artist, exact: true }).first().click();
  const yours = page.locator("section", {
    has: page.getByRole("heading", { name: "Your tracks" }),
  });
  await expect(yours.getByRole("link", { name: "Near Dark" })).toBeVisible();
  await expect(yours.getByRole("link", { name: "Roads" })).toHaveCount(0);
});
