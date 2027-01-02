import { choose, expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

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
  // Level with the middle of the name's capitals, which are 0.72 of the font size, and a bit smaller.
  const name = await page.getByRole("heading", { level: 1 }).evaluate((heading) => {
    const mark = document.createElement("span");
    mark.style.display = "inline-block";
    heading.append(mark);
    const line = mark.getBoundingClientRect().bottom;
    mark.remove();
    return { line, size: parseFloat(getComputedStyle(heading).fontSize) };
  });
  expect(Math.abs(at.y + at.height / 2 - (name.line - 0.36 * name.size))).toBeLessThan(1);
  expect(at.height / name.size).toBeCloseTo(0.58, 1);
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
  await choose(page, "Country", "Not shown");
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

test("the preview of what plays looks as on the profile", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  await send(request, "PATCH", "/v1/me", account.token, {
    accent: "#20c040",
    theme: { font: "serif", corners: "square", texture: "dots", cards: "outline" },
  });
  await signedIn(page, account);
  const panel = page.getByTestId("now-playing");
  const looks = () =>
    panel.evaluate((node) => {
      const style = getComputedStyle(node);
      const themed = getComputedStyle(node.closest(".themed")!, "::after");
      return {
        serif: style.fontFamily.includes("Georgia"),
        radius: style.borderTopLeftRadius,
        accent: style.getPropertyValue("--color-accent").trim(),
        texture: themed.backgroundImage.startsWith("radial-gradient"),
      };
    });
  const chosen = { serif: true, radius: "0px", accent: "#20c040", texture: true };
  await page.goto("/settings/now-playing");
  expect(await looks()).toEqual(chosen);
  await page.goto(`/user/${account.username}`);
  expect(await looks()).toEqual(chosen);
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
  const panel = page.getByTestId("now-playing");
  const lit = () => panel.evaluate((node) => getComputedStyle(node).getPropertyValue("--ambient"));

  await page.goto("/settings/now-playing");
  await expect(panel).toContainText("Near Dark");
  await expect(panel.locator(".visualizer")).toHaveCount(1);
  await choose(page, "Color", "Your own color");
  await page.getByLabel("Color code").fill("#ff8040");
  for (const [option, kind] of [
    ["Blocks", "blocks"],
    ["Dots", "dots"],
    ["Wave", "wave"],
    ["Rings", "rings"],
  ] as const) {
    await choose(page, "Visualizer", option);
    await save();
    await page.reload();
    await expect(panel.locator(`.visualizer.${kind}`)).toHaveCount(1);
    // Bars once had no height, as another class of the same name aligned them.
    if (kind === "blocks") {
      const lowest = await panel
        .locator(".visualizer > span")
        .evaluateAll((bars) => Math.min(...bars.map((bar) => (bar as HTMLElement).offsetHeight)));
      expect(lowest).toBeGreaterThan(20);
    }
  }
  await choose(page, "Visualizer", "Mirrored bars");
  await choose(page, "Background", "Still light");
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
    await panel
      .locator(".ambient-cover > i")
      .first()
      .evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("none");
  await visitor.goto(profile);
  await expect(visitor.getByTestId("now-playing")).toContainText("Near Dark");

  await page.goto("/settings/now-playing");
  await choose(page, "Visualizer", "None");
  await choose(page, "Background", "Plain");
  await choose(page, "Who sees it", "Only you");
  await save();
  // Without loading the page again.
  await expect(visitor.getByTestId("now-playing")).toHaveCount(0);
  await visitor.reload();
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(visitor.getByTestId("now-playing")).toHaveCount(0);
  await page.goto(profile);
  await expect(panel).toContainText("Near Dark");
  await expect(panel.locator(".visualizer, .ambient-cover")).toHaveCount(0);
  await visitor.context().close();
});

for (const motion of ["no-preference", "reduce"] as const)
  test(`the next song ${motion === "reduce" ? "stands there at once for who wants less motion" : "fades over the last one"}`, async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    const account = await newAccount(request);
    const listen = (title: string, album: string) =>
      send(request, "PUT", "/v1/now-playing", account.token, { artist: "Burial", title, album });
    await listen("Near Dark", "Untrue");
    await page.goto(`/user/${account.username}`);
    const panel = page.getByTestId("now-playing");
    await expect(panel).toContainText("Near Dark");
    await page.waitForLoadState("networkidle").catch(() => {});
    // The longest that what is on its way in or out takes: the names, as the cover has to load first.
    const longest = panel.evaluate(
      (node) =>
        new Promise<number>((resolve) => {
          const seen = new MutationObserver(() => {
            if (!node.textContent?.includes("Rival Dealer")) return;
            seen.disconnect();
            setTimeout(() => {
              const parts = node.querySelectorAll(
                'div:has(> p > a[href^="/track/"]), span:has(> span > img)',
              );
              const ends = Array.from(parts).flatMap((part) =>
                part.getAnimations().map((a) => Number(a.effect!.getComputedTiming().endTime)),
              );
              resolve(Math.max(0, ...ends));
            }, 50);
          });
          seen.observe(node, { subtree: true, childList: true, characterData: true });
        }),
    );
    await listen("Rival Dealer", "Rival Dealer");
    if (motion === "reduce") expect(await longest).toBe(0);
    else expect(await longest).toBeGreaterThanOrEqual(200);
    await expect(panel.locator('a[href^="/track/"]')).toHaveText(["Rival Dealer"]);
    await expect(panel.locator("img")).toHaveCount(1);
  });

test("a slow cover fades in once it is there, and the last one stays until then", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const listen = (title: string, album: string) =>
    send(request, "PUT", "/v1/now-playing", account.token, { artist: "Burial", title, album });
  await listen("Near Dark", "Untrue");
  await page.goto(`/user/${account.username}`);
  const panel = page.getByTestId("now-playing");
  await expect(panel).toContainText("Near Dark");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.route("**/art/albums/**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  // In each frame: how much of a loaded cover can be seen, and how many steps the next one came in with.
  const frames = panel.evaluate(
    (node) =>
      new Promise<{ least: number; between: number }>((resolve) => {
        const first = node.querySelector("img")!.currentSrc;
        const seen = { least: 1, between: 0 };
        const start = performance.now();
        const look = () => {
          const covers = Array.from(node.querySelectorAll("img")).map((image) => {
            let opacity = image.complete && image.naturalWidth > 0 ? 1 : 0;
            for (let at: Element = image; at !== node; at = at.parentElement!)
              opacity *= Number(getComputedStyle(at).opacity);
            return { opacity, next: image.currentSrc !== first };
          });
          seen.least = Math.min(seen.least, Math.max(0, ...covers.map((cover) => cover.opacity)));
          if (covers.some(({ opacity, next }) => next && opacity > 0.05 && opacity < 0.95))
            seen.between += 1;
          if (performance.now() - start < 4000) requestAnimationFrame(look);
          else resolve(seen);
        };
        look();
      }),
  );
  await listen("Rival Dealer", "Rival Dealer");
  const { least, between } = await frames;
  expect(least).toBeGreaterThan(0.9);
  expect(between).toBeGreaterThan(5);
  await expect(panel.locator("img")).toHaveCount(1);
});
