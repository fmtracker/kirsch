import { readFile } from "node:fs/promises";
import { expect, newAccount, play, test } from "./fixtures.ts";

test("each part of the report is saved as an image", async ({ page, request }) => {
  const account = await newAccount(request);
  // femme looks up the genres of artists it can find, so nobody may know these.
  const [first, second] = [`${account.username} one`, `${account.username} two`];
  await play(request, account, [
    { artist: first, title: "Archangel", album: "Untrue", ago: 3600 },
    { artist: first, title: "Near Dark", album: "Untrue", ago: 7200 },
    { artist: second, title: "Roads", album: "Dummy", ago: 10_800 },
  ]);
  await page.goto(`/user/${account.username}/report?period=7d`);
  await page.getByRole("link", { name: "Make an image" }).click();

  const parts = [
    { name: "Summary", file: "summary", says: "3 plays" },
    { name: "Artists", file: "artists", says: `${first}, ${second}` },
    { name: "Albums", file: "albums", says: "Untrue, Dummy" },
    { name: "Tracks", file: "tracks", says: "Roads" },
    { name: "When", file: "when", says: "most at" },
  ];
  const choice = page.getByRole("navigation", { name: "What it shows" });
  for (const { name, file, says } of parts) {
    await choice.getByRole("link", { name, exact: true }).click();
    const picture = page.getByRole("img", { name: `${account.username}'s` });
    await expect(picture).toHaveAttribute("alt", new RegExp(`last 7 days: .*${says}`));
    const [saved] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download" }).click(),
    ]);
    expect(saved.suggestedFilename()).toBe(`${account.username}-${file}-7d.png`);
    const png = await readFile(await saved.path());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350]);
  }

  // Nothing is known about their genres.
  await choice.getByRole("link", { name: "Genres", exact: true }).click();
  await expect(page.getByText("Nothing to show here")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download" })).toHaveCount(0);
});

test("the album collage is still drawn and saved", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Burial", title: "Archangel", album: "Untrue", ago: 3600 },
  ]);
  await page.goto(`/user/${account.username}/collage?period=7d`);
  const [saved] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download" }).click(),
  ]);
  expect(saved.suggestedFilename()).toBe(`${account.username}-albums-7d.png`);
  const png = await readFile(await saved.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1200]);
});
