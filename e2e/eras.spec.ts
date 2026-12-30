import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

test.use({ timezoneId: "UTC" });

const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);

test("someone names eras, which visitors go through one by one", async ({
  page,
  request,
  browser,
}) => {
  const account = await newAccount(request);
  await play(request, account, [
    { artist: "Portishead", title: "Roads", album: "Dummy", ago: 20 * 86_400 },
    { artist: "Portishead", title: "Glory Box", album: "Dummy", ago: 20 * 86_400 + 600 },
    { artist: "Burial", title: "Archangel", album: "Untrue", ago: 3 * 86_400 },
  ]);
  await signedIn(page, account);
  const profile = `/user/${account.username}`;
  await page.goto("/settings/eras");
  await page.waitForLoadState("networkidle").catch(() => {});

  const form = page.locator("section", { has: page.getByRole("heading", { name: "A new era" }) });
  const add = async (title: string, from: string, to: string, note = "") => {
    await form.getByLabel("Title").fill(title);
    await form.getByLabel("First day", { exact: true }).fill(from);
    await form.getByLabel("Last day", { exact: true }).fill(to);
    await form.getByLabel("A few words").fill(note);
    await form.getByRole("button", { name: "Add era" }).click();
  };
  await add("Trip hop autumn", day(25), day(15), "Rain, mostly.");
  await expect(page.getByRole("region", { name: "Trip hop autumn" })).toContainText("2 plays");
  await expect(form.getByLabel("Title")).toHaveValue("");
  // An end before the beginning is refused, and what was filled in stays.
  await add("Night buses", day(5), day(9));
  await expect(page.getByRole("alert")).toContainText("ends on the day it begins or later");
  await expect(form.getByLabel("Title")).toHaveValue("Night buses");
  await form.getByLabel("Last day", { exact: true }).fill("");
  await form.getByRole("button", { name: "Add era" }).click();
  const buses = page.getByRole("region", { name: "Night buses" });
  await expect(buses).toContainText("Since");
  await expect(buses).toContainText("1 play");

  const bytes = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(1600, 400);
    const draw = canvas.getContext("2d")!;
    draw.fillStyle = "#e03020";
    draw.fillRect(0, 0, 1600, 400);
    return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
  });
  await buses
    .getByLabel("Add a banner")
    .setInputFiles({ name: "b.png", mimeType: "image/png", buffer: Buffer.from(bytes) });
  await page.getByRole("button", { name: "Save banner" }).click();
  await expect(buses.getByRole("button", { name: "Remove the banner" })).toBeVisible();

  await page.getByRole("button", { name: "Edit Trip hop autumn" }).click();
  const autumn = page.getByRole("region", { name: "Trip hop autumn" });
  await autumn.getByLabel("Title").fill("Bristol autumn");
  await autumn.getByText("Its own color").click();
  await autumn.getByLabel("Color code").fill("#20c040");
  await autumn.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("region", { name: "Bristol autumn" })).toBeVisible();

  // The latest comes first.
  const visitor = await browser.newContext({ timezoneId: "UTC" });
  const other = await visitor.newPage();
  await other.goto(new URL(profile, page.url()).href);
  const block = other.locator("section", { has: other.getByRole("heading", { name: "Eras" }) });
  await expect(block.getByRole("listitem")).toHaveCount(2);
  await expect(block.getByRole("listitem").first()).toContainText("Night buses");
  await block.getByRole("link", { name: "Night buses" }).click();
  await expect(other.getByRole("heading", { name: "Night buses" })).toBeVisible();
  const tracks = other.locator("section", {
    has: other.getByRole("heading", { name: "Top tracks" }),
  });
  await expect(tracks.getByRole("listitem")).toHaveCount(1);
  await expect(tracks).toContainText("Archangel");
  // Red like its banner, and then the green that was chosen.
  const color = () =>
    other
      .getByRole("navigation", { name: "Eras" })
      .getByRole("link")
      .first()
      .evaluate((link) =>
        getComputedStyle(link)
          .color.match(/[\d.]+/g)!
          .map(Number),
      );
  await expect.poll(async () => (await color())[0]! > (await color())[1]! + 80).toBe(true);
  await other.getByRole("link", { name: "Before: Bristol autumn" }).click();
  await expect(other.getByRole("heading", { name: "Bristol autumn" })).toBeVisible();
  await expect(other.getByText("Rain, mostly.")).toBeVisible();
  await expect(tracks.getByRole("listitem")).toHaveCount(2);
  await expect(tracks).toContainText("Roads");
  await expect.poll(async () => (await color())[1]! > (await color())[0]! + 80).toBe(true);
  await visitor.close();

  await page.getByRole("button", { name: "Delete Night buses" }).click();
  await expect(buses).toHaveCount(0);
  await page.goto(profile);
  await expect(page.locator("section").getByRole("link", { name: "Bristol autumn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Night buses" })).toHaveCount(0);
});
