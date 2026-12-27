import type { APIRequestContext, Page } from "@playwright/test";
import { type Account, expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

async function as(page: Page, account: Account) {
  await page.context().clearCookies();
  await signedIn(page, account);
}

async function trackIds(request: APIRequestContext, account: Account) {
  const path = `/v1/users/${account.username}/scrobbles?limit=50`;
  const answer = (await (await send(request, "GET", path, account.token)).json()) as {
    scrobbles: { track: { id: number; title: string } }[];
  };
  return new Map(answer.scrobbles.map(({ track }) => [track.title, track.id]));
}

const titles = (page: Page) => page.locator("main ol a[href^='/track/']");

test("following shows on both profiles and on Home, and friends are marked", async ({
  page,
  request,
}) => {
  const [ada, bob] = [await newAccount(request), await newAccount(request)];
  await play(request, ada, [{ artist: "Burial", title: "Archangel", ago: 900 }]);
  await play(request, bob, [{ artist: "Björk", title: "Hunter", ago: 600 }]);
  await as(page, ada);
  await page.goto("/home");
  await expect(page.getByText("Follow someone on their profile")).toBeVisible();

  await page.goto(`/user/${bob.username}`);
  await page.getByRole("button", { name: `Follow: ${bob.username}` }).click();
  await expect(
    page.getByRole("button", { name: `Following. Unfollow ${bob.username}` }),
  ).toBeVisible();
  await page.getByRole("link", { name: "1 follower", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Followers" })).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: ada.username }).last(),
  ).toHaveAttribute("href", `/user/${ada.username}`);

  await page.goto("/home");
  const section = page.locator("section").filter({ hasText: "People you follow" });
  await expect(section.getByRole("link", { name: "Hunter" })).toBeVisible();
  await send(request, "PUT", "/v1/now-playing", bob.token, { artist: "Björk", title: "Jóga" });
  await page.reload();
  await expect(section.getByRole("link", { name: "Jóga" })).toBeVisible();
  await expect(section.getByText("Now", { exact: true })).toBeVisible();

  await as(page, bob);
  await page.goto(`/user/${ada.username}`);
  const button = page.getByRole("button", { name: ada.username });
  await expect(button).toHaveText("Follow back");
  await button.click();
  // Still under the pointer, but it says what it became before what it would do next.
  await expect(button.getByText("Friends")).toBeVisible();
  const width = (await button.boundingBox())?.width;
  await page.mouse.move(0, 0);
  await button.hover();
  await expect(button.getByText("Unfollow")).toBeVisible();
  await expect(button.getByText("Friends")).toBeHidden();
  expect((await button.boundingBox())?.width).toBe(width);
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await page.mouse.move(0, 0);
    await expect(button.getByText("Friends")).toBeVisible();
    await button.tap();
    await expect(button.getByText("Unfollow")).toBeVisible();
    await button.tap();
  } else await button.click();
  await expect(button).toHaveText("Follow back");

  // On one's own profile there is nobody to follow.
  await page.goto(`/user/${bob.username}`);
  await expect(page.getByRole("button", { name: /^Follow/ })).toHaveCount(0);
});

test("a playlist is made from a track, put in order, changed and deleted", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Burial", title: "Archangel", ago: 900 },
    { artist: "Björk", title: "Hunter", ago: 600 },
    { artist: "Portishead", title: "Roads", ago: 300 },
  ]);
  await as(page, account);
  const tracks = await trackIds(request, account);
  await page.goto(`/track/${tracks.get("Archangel")}`);
  await page.getByRole("button", { name: "Add to playlist" }).click();
  const adder = page.getByRole("dialog", { name: "Add Archangel to a playlist" });
  await expect(adder.getByText("You have no playlists yet")).toBeVisible();
  await adder.getByLabel("Title of a new playlist").fill("Night drive");
  await adder.getByRole("button", { name: "Create" }).click();
  await expect(adder.getByLabel("Night drive")).toBeChecked();
  await adder.getByLabel("Night drive").click();
  await expect(adder.getByLabel("Night drive")).not.toBeChecked();
  await adder.getByLabel("Night drive").click();
  await expect(adder.getByLabel("Night drive")).toBeChecked();
  await adder.getByRole("button", { name: "Done" }).click();

  // From a play too.
  await page.goto(`/user/${account.username}/library`);
  await page.getByRole("button", { name: "Change this play of Hunter" }).click();
  await page.getByRole("button", { name: "Add to playlist" }).click();
  await page.getByRole("dialog").getByLabel("Night drive").click();
  await expect(page.getByRole("dialog").getByLabel("Night drive")).toBeChecked();
  await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();

  await page.goto(`/user/${account.username}/playlists`);
  await page.getByRole("link", { name: "Night drive" }).click();
  await expect(titles(page)).toHaveText(["Archangel", "Hunter"]);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByLabel("Find tracks to add").fill("roads");
  const found = page.getByRole("list", { name: "Found tracks" }).getByRole("listitem");
  const roads = found.filter({ hasText: "Portishead" });
  await roads.getByRole("button", { name: "Add Roads" }).click();
  await expect(roads.getByText("Added")).toBeVisible();
  await page.getByLabel("Find tracks to add").fill("");
  await expect(titles(page)).toHaveText(["Archangel", "Hunter", "Roads"]);

  await page.getByRole("button", { name: "Change Roads" }).click();
  await page.getByRole("button", { name: "Move to the top" }).click();
  await expect(titles(page)).toHaveText(["Roads", "Archangel", "Hunter"]);
  // The menu of the last track is on its way out for a moment.
  await expect(page.getByRole("button", { name: "Move down" })).toHaveCount(0);
  await page.getByRole("button", { name: "Change Archangel" }).click();
  await page.getByRole("button", { name: "Move down" }).click();
  await expect(titles(page)).toHaveText(["Roads", "Hunter", "Archangel"]);
  const rows = page.locator("main ol > li");
  await rows.nth(0).dragTo(rows.nth(2));
  await expect(titles(page)).toHaveText(["Hunter", "Archangel", "Roads"]);
  await rows.nth(2).dragTo(rows.nth(1));
  await expect(titles(page)).toHaveText(["Hunter", "Roads", "Archangel"]);
  await page.getByRole("button", { name: "Change Hunter" }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(titles(page)).toHaveText(["Roads", "Archangel"]);

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Edit playlist" });
  await editor.getByLabel("Title").fill("");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(editor.getByText("Fill this in")).toBeVisible();
  await editor.getByLabel("Title").fill("Day <b>drive</b>");
  await editor.getByLabel("Description").fill("For the road");
  await editor.getByLabel("Private").check();
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Day <b>drive</b>");
  await expect(page.getByText("For the road").first()).toBeVisible();

  const address = page.url();
  await page.context().clearCookies();
  expect((await page.goto(address))?.status()).toBe(404);
  await as(page, account);
  await page.goto(address);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(new RegExp(`/user/${account.username}/playlists$`));
  await expect(page.getByText("No playlists yet")).toBeVisible();
});

test("friends join a private playlist with the link and fill it together", async ({
  page,
  request,
}) => {
  const [owner, guest] = [await newAccount(request), await newAccount(request)];
  await play(request, guest, [{ artist: "Slowdive", title: "Alison", ago: 600 }]);
  const alison = (await trackIds(request, guest)).get("Alison");
  await as(page, owner);
  await page.goto(`/user/${owner.username}/playlists`);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "New playlist" }).click();
  const maker = page.getByRole("dialog", { name: "New playlist" });
  await maker.getByLabel("Title").fill("Ours");
  await maker.getByLabel("Private").check();
  await maker.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ours");
  const address = page.url();
  await page.getByRole("button", { name: "Create a link" }).click();
  const link = await page.locator("code", { hasText: "invite=" }).innerText();

  await as(page, guest);
  expect((await page.goto(address))?.status()).toBe(404);
  await page.goto(link);
  await expect(page.getByLabel("Find tracks to add")).toHaveCount(0);
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page).toHaveURL(address);
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
  await send(
    request,
    "PUT",
    `/v1/playlists/${address.split("/").pop()}/tracks/${alison}`,
    guest.token,
  );

  await as(page, owner);
  await page.goto(address);
  await expect(titles(page)).toHaveText(["Alison"]);
  await expect(page.getByRole("link", { name: `Added by ${guest.username}` })).toBeVisible();
  await page.getByRole("button", { name: "Turn off" }).click();
  await expect(page.getByRole("button", { name: "Create a link" })).toBeVisible();

  await page.context().clearCookies();
  expect((await page.goto(link))?.status()).toBe(404);
  await as(page, guest);
  await page.goto(address);
  await page.getByRole("button", { name: "Leave this playlist" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL(new RegExp(`/user/${guest.username}/playlists$`));
  expect((await page.goto(address))?.status()).toBe(404);
});
