import { expect, login, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("a chosen country shows as a flag with a tooltip, and none shows without one", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  const profile = `/user/${account.username}`;
  const flag = page.getByRole("img", { name: "South Korea" });
  await page.goto(profile);
  await expect(page.locator('img[src^="/flags/"]')).toHaveCount(0);

  await page.goto("/settings/profile");
  const country = page.getByRole("combobox", { name: "Country" });
  await country.click();
  const list = page.getByRole("listbox", { name: "Country" });
  expect((await list.boundingBox())!.height).toBeLessThanOrEqual(320);
  // More than the first letter counts, spaces too.
  await page.keyboard.type("south k");
  await expect(list.getByRole("option", { name: "South Korea" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(country).toHaveText("South Korea");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.goto(profile);
  await expect(flag).toBeVisible();
  const at = (await flag.boundingBox())!;
  // It stands on the line of the name, as tall as its capitals.
  const name = await page.getByRole("heading", { level: 1 }).evaluate((heading) => {
    const mark = document.createElement("span");
    mark.style.display = "inline-block";
    heading.append(mark);
    const line = mark.getBoundingClientRect().bottom;
    mark.remove();
    return { line, size: parseFloat(getComputedStyle(heading).fontSize) };
  });
  expect(Math.abs(at.y + at.height - name.line)).toBeLessThan(1);
  expect(at.height / name.size).toBeCloseTo(0.72, 1);
  expect(at.width / at.height).toBeCloseTo(1.5, 1);
  expect(await flag.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  const tip = page.getByRole("tooltip");
  await flag.hover();
  await expect(tip).toHaveText("South Korea");
  // Grown to its full size, its arrow is over the middle of the flag.
  await expect(async () => {
    const box = (await tip.boundingBox())!;
    const arrow = await tip.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).getPropertyValue("--arrow")),
    );
    expect(Math.abs(box.x + arrow - (at.x + at.width / 2))).toBeLessThan(1);
  }).toPass({ timeout: 2000 });
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();

  await page.goto("/settings/profile");
  await country.click();
  await page.getByRole("option", { name: "Not shown" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.goto(profile);
  await expect(page.locator('img[src^="/flags/"]')).toHaveCount(0);
});

test("a tooltip has its text on one line, from its first frame to its last", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await send(request, "PATCH", "/v1/me", account.token, { country: "KR" });
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  await signedIn(page, account);
  await page.goto(`/user/${account.username}`);
  const flag = page.getByRole("img", { name: "South Korea" });
  const time = page.locator("main time").first();
  await time.scrollIntoViewIfNeeded();
  const most = page.evaluate(() => {
    const { promise, resolve } = Promise.withResolvers<number>();
    const text = document.createRange();
    const end = performance.now() + 2500;
    let lines = 0;
    const look = () => {
      const tip = document.querySelector(".tip");
      if (tip) {
        text.selectNodeContents(tip);
        lines = Math.max(lines, text.getClientRects().length);
      }
      if (performance.now() < end) requestAnimationFrame(look);
      else resolve(lines);
    };
    look();
    return promise;
  });
  // Gone again before it has come in.
  await flag.hover();
  await page.mouse.move(0, 0);
  // A wide one after a narrow one, which on a phone is near the right edge.
  await flag.hover();
  await time.hover();
  await page.mouse.move(0, 0);
  expect(await most).toBe(1);
});

test("the name stands below the avatar", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/profile");
  const png = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(64, 64);
    canvas.getContext("2d")!.fillRect(0, 0, 64, 64);
    return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
  });
  const sent = await request.put(
    `${process.env.FEMME_API_URL ?? "http://127.0.0.1:5882"}/v1/me/avatar`,
    { headers: { authorization: `Bearer ${account.token}` }, data: Buffer.from(png) },
  );
  expect(sent.ok()).toBe(true);
  await page.goto(`/user/${account.username}`);
  const avatar = (await page.locator('main header img[src^="/art/profiles/"]').boundingBox())!;
  const name = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  expect(name.y).toBeGreaterThanOrEqual(avatar.y + avatar.height);
  expect(Math.abs(name.x - avatar.x)).toBeLessThan(1);
});

test("someone changes how what they play shows, and hides it from others", async ({
  page,
  request,
  browser,
}) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  await send(request, "PUT", "/v1/now-playing", account.token, {
    artist: "Burial",
    title: "Near Dark",
  });
  await signedIn(page, account);
  const save = async () => {
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  };
  const choose = async (name: string, option: string) => {
    await page.getByRole("combobox", { name }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  };
  const panel = page.getByTestId("now-playing");
  const lit = () => panel.evaluate((node) => getComputedStyle(node).getPropertyValue("--ambient"));

  await page.goto("/settings/now-playing");
  await expect(panel).toContainText("Near Dark");
  await expect(panel.locator(".visualizer")).toHaveCount(1);
  await choose("Color", "Your own color");
  await page.getByLabel("Color code").fill("#ff8040");
  for (const [option, kind] of [
    ["Blocks", "blocks"],
    ["Dots", "dots"],
    ["Wave", "wave"],
    ["Rings", "rings"],
  ] as const) {
    await choose("Visualizer", option);
    await save();
    await page.reload();
    await expect(panel.locator(`.visualizer.${kind}`)).toHaveCount(1);
  }
  await choose("Visualizer", "Mirrored bars");
  await choose("Background", "Still light");
  await page.getByLabel("Show the cover").uncheck();
  // The preview has it before it is saved.
  await expect(panel.locator(".visualizer.mirror")).toHaveCount(1);
  await expect(panel.locator("img")).toHaveCount(0);
  await save();

  const visitor = await (await browser.newContext()).newPage();
  const profile = `http://localhost:4173/user/${account.username}`;
  await page.goto(profile);
  await expect(panel.locator(".visualizer.mirror")).toHaveCount(1);
  await expect(panel.locator("img")).toHaveCount(0);
  await expect.poll(lit).toBe("rgb(255, 128, 64)");
  expect(
    await panel.locator(".ambient-light").evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("none");
  await visitor.goto(profile);
  await expect(visitor.getByTestId("now-playing")).toContainText("Near Dark");

  await page.goto("/settings/now-playing");
  await choose("Visualizer", "None");
  await choose("Background", "Plain");
  await choose("Who sees it", "Only you");
  await save();
  // Without loading the page again.
  await expect(visitor.getByTestId("now-playing")).toHaveCount(0);
  await visitor.reload();
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(visitor.getByTestId("now-playing")).toHaveCount(0);
  await page.goto(profile);
  await expect(panel).toContainText("Near Dark");
  await expect(panel.locator(".visualizer, .ambient-light")).toHaveCount(0);
  await visitor.context().close();
});

test("admins see the dashboard, and add and remove each other", async ({ page, request }) => {
  const name = process.env.E2E_ADMIN;
  test.skip(!name, "E2E_ADMIN names no admin");
  const other = await newAccount(request);
  await signedIn(page, other);
  expect((await page.goto("/admin"))?.status()).toBe(404);

  await signedIn(page, await login(request, name!));
  await page.goto("/admin");
  await expect(page.getByText("Active users")).toBeVisible();
  await page.getByLabel("Username").fill("nobody-here");
  await page.getByRole("button", { name: "Add admin" }).click();
  await expect(page.getByText("No such user")).toBeVisible();
  await page.getByRole("button", { name: `Remove ${name}`, exact: true }).click();
  await expect(page.getByText("The last admin cannot be removed")).toBeVisible();
  await page.getByLabel("Username").fill(other.username);
  await page.getByRole("button", { name: "Add admin" }).click();
  const remove = page.getByRole("button", { name: `Remove ${other.username}` });
  await expect(remove).toBeVisible();

  await signedIn(page, other);
  await page.goto("/admin");
  await remove.click();
  await expect(page).toHaveURL(/\/home$/);
  expect((await page.goto("/admin"))?.status()).toBe(404);
});
