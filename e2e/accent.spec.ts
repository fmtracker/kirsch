import { expect, newAccount, signedIn, test } from "./fixtures.ts";

test("a profile shows the default, the banner's or a chosen colour", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  const settings = async () => {
    await page.goto("/settings/profile");
    await page.waitForLoadState("networkidle").catch(() => {});
  };
  const form = page.locator("form").filter({ has: page.getByText("Accent color") });
  const save = async () => {
    await form.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
  };
  /** The colour of the current tab of the profile, and of the site's own menu above it. */
  const shown = async () => {
    await page.goto(`/user/${account.username}`);
    const tab = page
      .getByRole("navigation", { name: "Profile" })
      .getByRole("link", { name: "Overview" });
    return tab.evaluate((link) => getComputedStyle(link).color);
  };
  const outside = () =>
    page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--color-accent").trim());
  const blue = "rgb(88, 191, 255)";
  expect(await shown()).toBe(blue);

  await settings();
  await form.getByText("Your own color").click();
  const code = form.getByLabel("Color code");
  for (const bad of ["#000000", "#FFFFFF", "red"]) {
    await code.fill(bad);
    await form.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("alert")).toContainText("Pure black and white do not work");
  }
  await code.fill("#ff8040");
  await expect(form.getByLabel("Hue")).toHaveValue("20");
  await save();
  expect(await shown()).toBe("rgb(255, 128, 64)");
  expect(await outside()).toBe("#58bfff");

  await settings();
  await expect(code).toHaveValue("#ff8040");
  await form.getByLabel("Hue").focus();
  await page.keyboard.press("Home");
  await expect(code).toHaveValue("#ff4040");

  await form.getByText("From your banner").click();
  await save();
  expect(await shown()).toBe(blue);

  await settings();
  const banner = async (label: string, color: string) => {
    const bytes = await page.evaluate(async (fill) => {
      const canvas = new OffscreenCanvas(1600, 400);
      const draw = canvas.getContext("2d")!;
      draw.fillStyle = "#303438";
      draw.fillRect(0, 0, 1600, 400);
      draw.fillStyle = fill;
      draw.fillRect(0, 0, 500, 400);
      return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
    }, color);
    const sent = page.waitForResponse((response) => response.url().includes("/api/me/banner"));
    await page
      .getByLabel(label)
      .setInputFiles({ name: "b.png", mimeType: "image/png", buffer: Buffer.from(bytes) });
    await page.getByRole("button", { name: "Save banner" }).click();
    expect((await sent).ok()).toBe(true);
  };
  const parts = (color: string) => color.match(/\d+/g)!.map(Number) as [number, number, number];
  await banner("Choose banner", "#20c040");
  const [r, g, b] = parts(await shown());
  expect(g).toBeGreaterThan(Math.max(r, b) + 80);

  await settings();
  await banner("Change banner", "#e03020");
  const second = parts(await shown());
  expect(second[0]).toBeGreaterThan(Math.max(second[1], second[2]) + 80);

  await settings();
  await form.getByText("Default", { exact: true }).click();
  await save();
  expect(await shown()).toBe(blue);
});
