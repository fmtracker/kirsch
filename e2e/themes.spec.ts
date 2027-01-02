import { choose, expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("a theme shows on the profile and its card, and a visitor takes it over", async ({
  page,
  request,
  browser,
}) => {
  const [maker, visitor] = [await newAccount(request), await newAccount(request)];
  await play(request, maker, [
    { artist: "米津玄師", title: "Lemon & Lime", album: "Lemon", ago: 600 },
  ]);
  await send(request, "PATCH", "/v1/me", maker.token, { accent: "#20c040" });

  await signedIn(page, maker);
  await page.goto("/settings/theme");
  await page.waitForLoadState("networkidle").catch(() => {});
  await choose(page, "Font", "Serif");
  await choose(page, "Corners", "Square");
  await choose(page, "Background", "Dots");
  await choose(page, "Panels", "Outline");
  const looks = (element: Element) => {
    const card = getComputedStyle(element.querySelector(".card")!);
    return {
      serif: getComputedStyle(element).fontFamily.includes("Georgia"),
      radius: card.borderTopLeftRadius,
      background: card.backgroundColor,
      texture: getComputedStyle(element, "::after").backgroundImage.startsWith("radial-gradient"),
    };
  };
  const chosen = { serif: true, radius: "0px", background: "rgba(0, 0, 0, 0)", texture: true };
  expect(await page.getByRole("region", { name: "Preview" }).evaluate(looks)).toEqual(chosen);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();

  // Another site shows the card, without a session.
  const context = await browser.newContext();
  const other = await context.newPage();
  const card = await other.request.get(`http://localhost:4173/user/${maker.username}/card.svg`);
  expect(card.headers()["content-type"]).toBe("image/svg+xml");
  const svg = await card.text();
  for (const part of ["Last played", "Lemon &amp; Lime", "米津玄師", "Georgia", 'stroke="#20c040"'])
    expect(svg).toContain(part);
  const image = page.getByRole("img", { name: `What ${maker.username} plays` });
  await expect
    .poll(() => image.evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBe(480);

  await send(request, "PUT", "/v1/now-playing", maker.token, {
    artist: "Burial",
    title: "Archangel",
  });
  await expect
    .poll(async () =>
      (await other.request.get(`http://localhost:4173/user/${maker.username}/card.svg`)).text(),
    )
    .toMatch(/Listening now[^]*Archangel[^]*class="bar"/);
  const png = await other.request.get(`http://localhost:4173/user/${maker.username}/card.png`);
  expect(png.headers()["content-type"]).toBe("image/png");
  // Twice as large as the other, for sharp screens.
  expect((await png.body()).readUInt32BE(16)).toBe(960);

  await signedIn(other, visitor);
  await other.goto(`http://localhost:4173/user/${maker.username}`);
  await other.waitForLoadState("networkidle").catch(() => {});
  expect(await other.locator(".themed").evaluate(looks)).toEqual(chosen);
  // Its buttons have the corners and the outline of its panels.
  const follow = other.getByRole("button", { name: `Follow: ${maker.username}` });
  await expect(follow).toHaveCSS("border-radius", "0px");
  const useTheme = other.getByRole("button", { name: "Use this theme" });
  await expect(useTheme).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  // It asks first, and nothing changes without a yes.
  const dialog = other.getByRole("dialog", { name: "Use this theme?" });
  await other.getByRole("button", { name: "Use this theme" }).click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  const mine = await send(request, "GET", `/v1/users/${visitor.username}`);
  expect(((await mine.json()) as { theme: { font: string } }).theme.font).toBe("standard");
  await other.getByRole("button", { name: "Use this theme" }).click();
  await dialog.getByRole("button", { name: "Use theme" }).click();
  await expect(other.getByRole("status")).toContainText(
    `Your profile has the theme of ${maker.username} now`,
  );
  await expect(other).toHaveURL(new RegExp(`/user/${maker.username}$`));
  await other.goto(`http://localhost:4173/user/${visitor.username}`);
  await expect(other.locator(".themed")).toHaveAttribute("data-cards", "outline");
  // A space would be as wide as a letter of the font.
  const gap = () =>
    other.getByRole("heading", { level: 1 }).evaluate((title) => {
      const text = document.createRange();
      const name = Array.from(title.childNodes).find((node) => node.textContent?.trim())!;
      text.setStart(name, name.textContent!.search(/\S/));
      text.setEnd(name, name.textContent!.trimEnd().length);
      const flag = title.querySelector("img")!.getBoundingClientRect();
      return Math.round(flag.left - text.getBoundingClientRect().right);
    });
  const size = await other
    .getByRole("heading", { level: 1 })
    .evaluate((title) => Number.parseFloat(getComputedStyle(title).fontSize));
  for (const font of ["standard", "serif", "mono"]) {
    await send(request, "PATCH", "/v1/me", visitor.token, {
      country: "US",
      theme: { font, corners: "standard", texture: "none", cards: "standard" },
    });
    await other.reload();
    await expect(other.locator(".themed")).toHaveAttribute("data-font", font);
    const wide = await gap();
    expect(wide).toBeGreaterThan(size * 0.1);
    expect(wide).toBeLessThan(size * 0.3);
  }
  // That made it the visitor's own theme.
  await send(request, "PUT", "/v1/me/theme", visitor.token, { from: maker.username });
  await other.reload();
  await expect(other.getByText("Theme by")).toContainText(maker.username);
  await expect(other.getByRole("button", { name: "Use this theme" })).toHaveCount(0);

  await send(request, "PATCH", "/v1/me", maker.token, { is_private: true });
  expect(
    (await other.request.get(`http://localhost:4173/user/${maker.username}/card.svg`)).status(),
  ).toBe(404);
  expect(
    (await other.request.get(`http://localhost:4173/user/${maker.username}/card.png`)).status(),
  ).toBe(404);
  await other.reload();
  await expect(other.getByText("Theme by")).toHaveCount(0);
  await context.close();
});

test("Monocraft shows on the profile, without asking Google", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  const asked: string[] = [];
  page.on("request", (sent) => asked.push(new URL(sent.url()).pathname));
  await page.goto("/settings/theme");
  await page.waitForLoadState("networkidle").catch(() => {});
  await choose(page, "Font", "Monocraft");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
  await page.goto("/settings/theme");
  await expect(page.getByRole("combobox", { name: "Font", exact: true })).toContainText(
    "Monocraft",
  );
  await expect(page.getByLabel("Name of the font")).toHaveCount(0);

  await page.goto(`/user/${account.username}`);
  const title = page.locator(".themed h1");
  await expect(title).toHaveCSS("font-family", /^"?Monocraft/);
  await expect
    .poll(() =>
      page.evaluate(() =>
        Array.from(document.fonts).some(
          (face) => face.family.replaceAll('"', "") === "Monocraft" && face.status === "loaded",
        ),
      ),
    )
    .toBe(true);
  expect(asked.filter((path) => path.startsWith("/fonts"))).toEqual([]);
});

test("a font of Google shows on the profile, and the browser never asks Google", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  const hosts = new Set<string>();
  page.on("request", (asked) => {
    if (asked.url().startsWith("http")) hosts.add(new URL(asked.url()).host);
  });
  await page.goto("/settings/theme");
  await page.waitForLoadState("networkidle").catch(() => {});
  await choose(page, "Font", "From Google Fonts");
  const name = page.getByLabel("Name of the font");
  await name.fill("Comic Sans");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Google Fonts has no font for text called Comic Sans").first(),
  ).toBeVisible();

  const drawn = (selector: string) =>
    page.locator(selector).evaluate(async (element) => {
      await document.fonts.ready;
      const family = getComputedStyle(element).fontFamily.split(",")[0]!.replaceAll('"', "");
      const loaded = Array.from(document.fonts).some(
        (face) => face.family.replaceAll('"', "") === family && face.status === "loaded",
      );
      return loaded ? family : null;
    });
  await name.fill("playfair display");
  await expect.poll(() => drawn(".themed.preview h2")).toBe("Playfair Display");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();

  await page.goto(`/user/${account.username}`);
  await expect.poll(() => drawn(".themed h1")).toBe("Playfair Display");
  expect([...hosts]).toEqual([new URL(page.url()).host]);

  await page.goto("/settings/theme");
  await page.waitForLoadState("networkidle").catch(() => {});
  await expect(name).toHaveValue("Playfair Display");
  await page.getByRole("combobox", { name: "Font", exact: true }).click();
  await page.getByRole("option", { name: "Serif", exact: true }).click();
  await expect(name).toHaveCount(0);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
  await page.goto(`/user/${account.username}`);
  await expect(page.locator(".themed")).toHaveAttribute("data-font", "serif");
});
