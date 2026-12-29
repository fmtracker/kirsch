import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

test("albums and a song are pinned with words, put in order and shown on the profile", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Portishead", title: "Roads", album: "Dummy", ago: 7200 },
    { artist: "Portishead", title: "Machine Gun", album: "Third", ago: 3600 },
  ]);
  await signedIn(page, account);
  const profile = `/user/${account.username}`;
  await page.goto(profile);
  await page.getByRole("link", { name: "Pin the albums and the song" }).click();
  await page.waitForLoadState("networkidle").catch(() => {});

  const save = async () => {
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  };
  await page.getByLabel("Find tracks to add").fill("Roads");
  await page.getByRole("button", { name: "Add Roads", exact: true }).first().click();
  await page.getByLabel("Your words about Roads").fill("The winter I moved out.\nStill hurts.");
  const albums = page.getByLabel("Find albums to add");
  for (const title of ["Dummy", "Third"]) {
    await albums.fill(title);
    // Enter does not send the form.
    await albums.press("Enter");
    await page
      .getByRole("button", { name: `Add ${title}`, exact: true })
      .first()
      .click();
  }
  await page.getByLabel("Your words about Third").fill("Loud");
  await page.getByRole("button", { name: "Move Third up" }).press("Enter");
  // It cannot go further, so the keyboard is on the way back.
  await expect(page.getByRole("button", { name: "Move Third down" })).toBeFocused();
  await save();

  await page.goto(profile);
  const shelf = page.locator("section", { has: page.getByRole("heading", { name: "Shelf" }) });
  await expect(shelf.getByRole("listitem")).toContainText(["Third", "Dummy"]);
  await expect(shelf.getByText("Loud")).toBeVisible();
  await expect(page.getByText("The winter I moved out.")).toBeVisible();
  await expect(page.getByText(/^1 play since /)).toBeVisible();

  await page.goto("/settings/shelf");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "Remove Roads" }).click();
  await page.getByRole("button", { name: "Remove Third" }).click();
  await save();
  await page.context().clearCookies();
  await page.goto(profile);
  await expect(shelf.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByText("Song of my life")).toHaveCount(0);
});
