import type { APIRequestContext, Page } from "@playwright/test";
import { expect, login, newAccount, play, send, signedIn, test } from "./fixtures.ts";

const name = process.env.E2E_ADMIN;
test.skip(!name, "E2E_ADMIN names no owner");

/** The page as the owner sees it. */
async function asOwner(page: Page, request: APIRequestContext) {
  const owner = await login(request, name!);
  await signedIn(page, owner);
  return owner;
}

/** Presses a button that asks first, and says yes. */
async function sure(page: Page, button: string, confirm: string) {
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: confirm, exact: true }).click();
}

const ownerPages = ["/admin/music", "/admin/settings", "/admin/admins", "/admin/log"];

test("the dashboard is a missing page for everyone else", async ({ page, request }) => {
  await signedIn(page, await newAccount(request));
  for (const path of ["/admin", "/admin/users", "/admin/content/shouts", ...ownerPages]) {
    expect((await page.goto(path))?.status(), path).toBe(404);
  }
});

test("admins see the numbers, and give and take roles", async ({ page, request }) => {
  const other = await newAccount(request);
  await asOwner(page, request);
  await page.goto("/admin");
  await expect(page.getByText("Active users")).toBeVisible();
  await page.getByRole("link", { name: "Admins" }).click();
  await page.getByLabel("Username").fill("nobody-here");
  await page.getByRole("button", { name: "Add admin" }).click();
  await expect(page.getByRole("alert")).toContainText("No such user");
  await sure(page, `Remove ${name}`, "Take the role");
  // femme keeps the last owner.
  await expect(page.getByRole("alert").last()).not.toContainText("No such user");
  await expect(page).toHaveURL(/\/admin\/admins$/);
  await page.getByLabel("Username").fill(other.username);
  await page.getByRole("button", { name: "Add admin" }).click();
  await expect(
    page.getByRole("button", { name: `Remove ${other.username}`, exact: true }),
  ).toBeVisible();

  await signedIn(page, other);
  await page.goto("/admin");
  const tabs = page.getByRole("navigation", { name: "Admin" });
  await expect(tabs.getByRole("link")).toHaveText(["Overview", "Users", "Content"]);
  for (const path of ownerPages) {
    expect((await page.goto(path))?.status(), path).toBe(404);
  }
  // A moderator cannot touch an admin.
  await page.goto(`/admin/users/${name}`);
  await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
  await expect(page.getByRole("button", { name: `Suspend ${name}` })).toHaveCount(0);

  await asOwner(page, request);
  await page.goto("/admin/admins");
  await sure(page, `Remove ${other.username}`, "Take the role");
  await expect(page.getByText(`${other.username} has no role now`)).toBeVisible();
  await signedIn(page, other);
  expect((await page.goto("/admin"))?.status()).toBe(404);
});

test("someone is suspended with a reason, and let in again", async ({ page, request }) => {
  const other = await newAccount(request);
  await asOwner(page, request);
  await page.goto("/admin/users");
  await page.getByRole("searchbox", { name: "Search by username or name" }).fill(other.username);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page
    .getByRole("list", { name: "Users" })
    .getByRole("link", { name: other.username })
    .click();
  await page.getByLabel("Reason for a suspension").fill("Too many shouts");
  await page.getByRole("button", { name: `Suspend ${other.username}` }).click();
  await expect(page.getByText(/Suspended .*: Too many shouts/)).toBeVisible();
  await page.goto(`/admin/users?filter=suspended&q=${other.username}`);
  await expect(page.getByRole("list", { name: "Users" })).toContainText(other.username);

  await page.goto(`/admin/users/${other.username}`);
  await page.getByRole("button", { name: "Lift the suspension" }).click();
  await expect(page.getByText("The suspension is lifted")).toBeVisible();
  await expect(page.getByRole("button", { name: `Suspend ${other.username}` })).toBeVisible();
  await login(request, other.username);
});

test("a reset link is shown once, and an account is renamed and deleted", async ({
  page,
  request,
}) => {
  const other = await newAccount(request);
  await asOwner(page, request);
  await page.goto(`/admin/users/${other.username}`);
  await page.getByRole("button", { name: "Make a password reset link" }).click();
  const link = page.getByText(/^http:\/\/localhost:4173\/reset\/\S+$/);
  await expect(link).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy the reset link" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Make a password reset link" })).toBeVisible();
  await expect(link).toHaveCount(0);

  const renamed = `${other.username}_2`;
  await page.getByLabel("Username", { exact: true }).fill(renamed);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/users/${renamed}$`));

  await page.getByLabel(`Type ${renamed} to confirm`).fill("someone");
  await page.getByRole("button", { name: `Delete ${renamed}` }).click();
  await expect(page.getByRole("alert")).toHaveText(`Type ${renamed} to confirm`);
  await page.getByLabel(`Type ${renamed} to confirm`).fill(renamed);
  await page.getByRole("button", { name: `Delete ${renamed}` }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  expect((await page.goto(`/admin/users/${renamed}`))?.status()).toBe(404);
});

test("a setting changes and goes back to its default", async ({ page, request }) => {
  const owner = await asOwner(page, request);
  const back = () =>
    send(request, "PATCH", "/v1/admin/settings", owner.token, {
      changes: { shouts_per_hour: null },
    });
  await back();
  try {
    await page.goto("/admin/settings");
    const shouts = page.getByRole("spinbutton", { name: "New shouts", exact: true });
    const standard = await shouts.inputValue();
    const reset = page.getByRole("button", { name: "Use the default for New shouts", exact: true });
    await expect(reset).toHaveCount(0);
    await shouts.fill("77");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(shouts).toHaveValue("77");
    await reset.click();
    await expect(shouts).toHaveValue(standard);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(shouts).toHaveValue(standard);
    await page.goto("/admin/log");
    await expect(
      page.getByRole("list", { name: "Log" }).getByRole("listitem").first(),
    ).toContainText("changed the setting New shouts");
  } finally {
    await back();
  }
});

test("a shout is removed, and the search stays", async ({ page, request }) => {
  const other = await newAccount(request);
  const body = `spam ${other.username}`;
  await send(request, "POST", `/v1/users/${other.username}/shouts`, other.token, { body });
  await asOwner(page, request);
  await page.goto("/admin/content/shouts");
  await page.getByRole("searchbox", { name: "Search shouts" }).fill(body);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("list", { name: "Shouts" })).toContainText(body);
  await sure(page, `Remove the shout by ${other.username}`, "Remove shout");
  await expect(page.getByText("The shout is removed")).toBeVisible();
  await expect(page.getByText("No shouts found.")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("q")).toBe(body);
  await page.goto(`/user/${other.username}/shouts`);
  await expect(page.getByText("No shouts yet.")).toBeVisible();
});

test("an artist is renamed for everyone", async ({ page, request }) => {
  const other = await newAccount(request);
  const artist = `Artist ${other.username}`;
  await play(request, other, [{ artist, title: "Archangel", ago: 3600 }]);
  await asOwner(page, request);
  await page.goto(`/admin/music?${new URLSearchParams({ q: artist })}`);
  await page
    .getByRole("list", { name: "Found artists" })
    .getByRole("link", { name: artist })
    .first()
    .click();
  const field = page.getByLabel("Name", { exact: true });
  await expect(field).toHaveValue(artist);
  await field.fill(`${artist} new`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${artist} new`);
  await page.getByRole("link", { name: "See the artist" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`${artist} new`);
});

test("a track leads to the covers that sources have for its album", async ({ page, request }) => {
  const other = await newAccount(request);
  const title = `Track ${other.username}`;
  await play(request, other, [{ artist: "Burial", title, album: "Untrue", ago: 3600 }]);
  await asOwner(page, request);
  await page.goto(`/admin/music?${new URLSearchParams({ q: title, kind: "tracks" })}`);
  await page
    .getByRole("list", { name: "Found tracks" })
    .getByRole("link", { name: title })
    .first()
    .click();
  await page.getByRole("link", { name: "Re-fetch the cover of Untrue" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Untrue");
  // Which sources have one is up to them.
  await expect(page.getByRole("list", { name: "Found pictures" })).toBeVisible();
});

test("all covers are re-fetched, and the log says so", async ({ page, request }) => {
  await asOwner(page, request);
  await page.goto("/admin/music");
  await sure(page, "Re-fetch all covers", "Re-fetch");
  await expect(page.getByText("All covers are re-fetched as they are shown")).toBeVisible();
  await page.goto("/admin/log");
  await expect(page.getByText("re-fetched all covers").first()).toBeVisible();
});

test("no page of the dashboard is wider than the window", async ({ page, request }) => {
  await asOwner(page, request);
  for (const path of [
    "/admin",
    "/admin/users",
    `/admin/users/${name}`,
    "/admin/content/shouts",
    "/admin/content/playlists",
    "/admin/content/apps",
    ...ownerPages,
  ]) {
    await page.goto(path);
    const wider = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wider, path).toBeLessThanOrEqual(0);
  }
});
