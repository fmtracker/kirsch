import { femme, choose, expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test.use({ timezoneId: "UTC" });

const today = () => new Date().toISOString().slice(0, 10);

test("days are picked in the calendar, by keyboard and by pointer", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 60 }]);
  await page.goto(`/user/${account.username}/library?from=2026-03-31`);
  const from = page.getByLabel("From", { exact: true });
  const button = page.getByRole("button", { name: "Choose a date: From" });

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Tuesday, March 31, 2026" })).toBeFocused();
  await page.keyboard.press("PageUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(from).toHaveValue("2026-03-01");
  await expect(button).toBeFocused();

  await button.click();
  await page.getByRole("button", { name: "Previous month" }).click();
  await page.getByRole("button", { name: "Tuesday, February 10, 2026" }).click();
  await expect(from).toHaveValue("2026-02-10");
  await page.getByRole("button", { name: "Show these days" }).click();
  await expect(page).toHaveURL(/from=2026-02-10/);
  await expect(page.getByRole("listitem").getByRole("link", { name: "Archangel" })).toBeVisible();
});

for (const { path, label, text } of [
  { path: "library?from=2026-03-31", label: "From", text: "2026-03-01" },
  { path: "compare", label: "Username", text: "grace" },
])
  test(`what was filled in at ${label} stays when the page loads its data again`, async ({
    page,
    request,
  }) => {
    const account = await newAccount(request);
    const listen = (title: string) =>
      send(request, "PUT", "/v1/now-playing", account.token, { artist: "Burial", title });
    await listen("Near Dark");
    await signedIn(page, account);
    await page.goto(`/user/${account.username}/${path}`);
    const playing = page.getByTestId("now-playing");
    await expect(playing).toContainText("Near Dark");
    await page.waitForLoadState("networkidle").catch(() => {});
    const field = page.getByLabel(label, { exact: true });
    await field.fill(text);
    // Another track makes the profile load its data again.
    const loaded = page.waitForResponse(/__data\.json/);
    await listen("Ghost Hardware");
    await (await loaded).finished();
    await expect(playing).toContainText("Ghost Hardware");
    await page.waitForTimeout(300);
    await expect(field).toHaveValue(text);
  });

test("a song that began while the page loaded makes it load its data again", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await send(request, "PUT", "/v1/now-playing", account.token, {
    artist: "Burial",
    title: "Near Dark",
  });
  // The first thing the stream tells is another song, from the same second.
  await page.route("**/api/now-playing/**", async (route) => {
    const { now_playing: play } = await (
      await request.get(`${femme}/v1/users/${account.username}`)
    ).json();
    const next = { ...play, track: { id: play.track.id + 1, title: "Ghost Hardware" } };
    await route.fulfill({
      contentType: "text/event-stream",
      body: `event: now_playing\ndata: ${JSON.stringify(next)}\n\n`,
    });
  });
  const loaded = page.waitForResponse(/__data\.json\?.*invalidated=1+$/);
  await page.goto(`/user/${account.username}/library`);
  expect((await loaded).ok()).toBe(true);
});

test("a half filled correction stays when another one is removed", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/corrections");
  const from = page.getByRole("group", { name: "From" });
  const to = page.getByRole("group", { name: "To" });
  await from.getByLabel("Artist").fill("Burail");
  await to.getByLabel("Artist").fill("Burial");
  await page.getByRole("button", { name: "Add correction" }).click();
  await expect(page.getByRole("button", { name: /^Delete the correction/ })).toHaveCount(1);
  // What was added is not offered again.
  await expect(from.getByLabel("Artist")).toHaveValue("");

  await choose(page, "Kind", "Album");
  await from.getByLabel("Artist").fill("Portished");
  await from.getByLabel("Album title").fill("Dumy");
  await page.getByRole("button", { name: /^Delete the correction/ }).click();
  await expect(page.getByRole("button", { name: /^Delete the correction/ })).toHaveCount(0);
  await page.waitForTimeout(300);
  await expect(from.getByLabel("Artist")).toHaveValue("Portished");
  await expect(from.getByLabel("Album title")).toHaveValue("Dumy");
});

test("a device code that is typed as the time zone is set stays", async ({ page, request }) => {
  await signedIn(page, await newAccount(request));
  const { promise: typed, resolve } = Promise.withResolvers<void>();
  await page.route(/__data\.json/, async (route) => {
    await typed;
    await route.continue();
  });
  const asked = page.waitForRequest(/__data\.json/);
  await page.goto("/oauth/device");
  const loaded = (await asked).response();
  const code = page.getByLabel("Code the app showed you");
  await code.fill("ABCD-EFGH");
  resolve();
  await (await loaded)?.finished();
  await page.waitForTimeout(300);
  await expect(code).toHaveValue("ABCD-EFGH");
});

test("a play is added at a picked day and typed time", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto(`/user/${account.username}/library`);
  await page.getByText("Add a play by hand").click();
  await page.getByRole("button", { name: "Add play" }).click();
  await expect(page.getByRole("alert")).toHaveText(["Fill this in", "Fill this in"]);
  await expect(page.getByLabel("Artist")).toBeFocused();

  await page.getByLabel("Artist").fill("Burial");
  await page.getByLabel("Track", { exact: true }).fill("Near Dark");
  await page.getByLabel("When", { exact: true }).fill("yesterday");
  await page.getByRole("button", { name: "Add play" }).click();
  await expect(page.getByRole("alert")).toHaveText("Write it as 2026-12-26 14:05");
  await page.getByLabel("When", { exact: true }).fill(`${today()} 00:01`);
  await page.getByRole("button", { name: "Add play" }).click();
  await expect(page.getByRole("listitem").getByRole("link", { name: "Near Dark" })).toBeVisible();
});

test("a list is chosen from by keyboard and by pointer", async ({ page, request }) => {
  await signedIn(page, await newAccount(request));
  await page.goto("/settings/corrections");
  const kind = page.getByRole("combobox", { name: "Kind" });
  const value = page.locator('input[name="kind"]');
  await kind.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(value).toHaveValue("artists");
  await expect(page.getByLabel("Artist title")).toHaveCount(0);
  await choose(page, "Kind", "Album");
  await expect(value).toHaveValue("albums");
  await kind.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(value).toHaveValue("albums");
});
