import {
  callbackServer,
  expect,
  login,
  newAccount,
  play,
  send,
  signedIn,
  test,
} from "./fixtures.ts";

/** A drawing of `width` by `height`, as a file to choose. */
const drawing = (width: number, height: number, color: string) => ({
  name: "picture.svg",
  mimeType: "image/svg+xml",
  buffer: Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`,
  ),
});

test("pictures and names show on the profile and in the menu", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  // Chromium cannot make a bitmap of an SVG file, so these are drawn as PNG first.
  const png = async (width: number, height: number, color: string) =>
    Buffer.from(
      await page.evaluate(
        async ([w, h, fill]) => {
          const canvas = new OffscreenCanvas(w, h);
          const draw = canvas.getContext("2d")!;
          draw.fillStyle = fill;
          draw.fillRect(0, 0, w, h);
          return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
        },
        [width, height, color] as const,
      ),
    );
  const file = (buffer: Buffer) => ({ name: "picture.png", mimeType: "image/png", buffer });

  await page.getByLabel("Choose avatar").setInputFiles(drawing(10, 10, "red"));
  await expect(page.getByText("This is not an image your browser can read")).toBeVisible();
  await page.getByLabel("Choose avatar").setInputFiles(file(await png(900, 600, "red")));
  await page.getByRole("button", { name: "Save avatar" }).click();
  await expect(page.getByLabel("Change avatar")).toBeAttached();
  // Neither a new picture nor the data it loads again takes away what is not saved yet.
  await page.getByLabel("Display name").fill("Ada");
  await page.getByLabel("Choose banner").setInputFiles(file(await png(3000, 900, "blue")));
  await page.getByRole("button", { name: "Save banner" }).click();
  await expect(page.getByLabel("Change banner")).toBeAttached();
  await expect(page.getByLabel("Display name")).toHaveValue("Ada");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByLabel("Display name")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);

  const name = `new_${account.username.slice(4)}`;
  await page.getByLabel("Display name").fill("Ada Lovelace ♥");
  await page.getByLabel("Username", { exact: true }).fill("ada");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("alert").last()).toHaveText("That username is taken");
  await page.getByLabel("Username", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();

  await page.goto(`/user/${name}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ada Lovelace ♥");
  await expect(page.getByText(`@${name}`).first()).toBeAttached();
  const shapes = await page
    .locator("main header img")
    .evaluateAll((images: HTMLImageElement[]) =>
      images.map((image) => `${image.naturalWidth}x${image.naturalHeight}`),
    );
  // The banner twice, as its own backdrop too.
  expect(shapes).toEqual(["1600x320", "1600x320", "512x512"]);
  expect((await page.goto(`/user/${account.username}`))?.status()).toBe(404);
});

test("a picture is saved as it was cropped", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  const bytes = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(900, 300);
    const draw = canvas.getContext("2d")!;
    for (const [i, color] of ["#ff0000", "#00ff00", "#0000ff"].entries()) {
      draw.fillStyle = color;
      draw.fillRect(i * 300, 0, 300, 300);
    }
    return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
  });
  const file = { name: "p.png", mimeType: "image/png", buffer: Buffer.from(bytes) };

  await page.getByLabel("Choose avatar").setInputFiles(file);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Choose avatar")).toBeAttached();

  // From the green middle to the blue end, and further than the picture goes.
  await page.getByLabel("Choose avatar").setInputFiles(file);
  const frame = (await page.getByRole("button", { name: "Position" }).boundingBox())!;
  const y = frame.y + frame.height / 2;
  await page.mouse.move(frame.x + frame.width - 5, y);
  await page.mouse.down();
  await page.mouse.move(frame.x - 200, y, { steps: 4 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Save avatar" }).click();
  await expect(page.getByLabel("Change avatar")).toBeAttached();
  const color = await page.locator("main [data-person] img").evaluate(async (img) => {
    const image = img as HTMLImageElement;
    await image.decode();
    const draw = new OffscreenCanvas(1, 1).getContext("2d")!;
    draw.drawImage(image, 0, 0, 1, 1);
    return [...draw.getImageData(0, 0, 1, 1).data];
  });
  expect(color[2]).toBeGreaterThan(200);
  expect(color[1]).toBeLessThan(60);
});

/** Two frames of one pixel, red and blue. */
const moving = Buffer.from(
  "47494638396101000100800000ff00000000ff21ff0b4e45545343415045322e30030100000021f904000a0000002c0000000001000100000202440100" +
    "21f904000a0000002c00000000010001000002024c01003b",
  "hex",
);

test("a moving picture keeps moving, but not for whoever asked for less", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  const file = { name: "moving.gif", mimeType: "image/gif", buffer: moving };
  await page.getByLabel("Choose avatar").setInputFiles({
    ...file,
    buffer: Buffer.concat([moving, Buffer.alloc(2_000_000)]),
  });
  await expect(page.getByText("An animated picture is at most 1.9 MB")).toBeVisible();
  // It is shown on the profile first, but not cropped.
  await page.getByLabel("Choose avatar").setInputFiles(file);
  const dialog = page.getByRole("dialog", { name: "Your new avatar" });
  await expect(dialog.getByRole("figure", { name: "On your profile" })).toBeVisible();
  await expect(dialog.getByRole("slider")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Save avatar" }).click();
  await expect(page.getByLabel("Change avatar")).toBeAttached();
  await page.getByLabel("Choose banner").setInputFiles(file);
  await page.getByRole("button", { name: "Save banner" }).click();
  await expect(page.getByLabel("Change banner")).toBeAttached();

  await page.goto(`/user/${account.username}`);
  const [backdrop, banner, avatar] = [0, 1, 2].map((i) => page.locator("main header img").nth(i));
  const path = (await avatar!.getAttribute("src"))!;
  const served = await page.request.get(path);
  expect(served.headers()["content-type"]).toBe("image/gif");
  expect(await served.body()).toEqual(moving);
  await expect(banner!).toHaveAttribute("src", /^\/art\/profiles\//);
  await expect(backdrop!).toHaveAttribute("src", /^data:image\/webp/);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(avatar!).toHaveAttribute("src", /^data:image\/webp/);
  await expect(banner!).toHaveAttribute("src", /^data:image\/webp/);
});

test("a background fills the window behind the whole profile, until it is removed", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  const picture = Buffer.from(
    await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(2400, 2400);
      const draw = canvas.getContext("2d")!;
      draw.fillStyle = "white";
      draw.fillRect(0, 0, 2400, 2400);
      const blob = await canvas.convertToBlob();
      return [...new Uint8Array(await blob.arrayBuffer())];
    }),
  );
  await page
    .getByLabel("Choose background")
    .setInputFiles({ name: "white.png", mimeType: "image/png", buffer: picture });
  await page.getByRole("button", { name: "Save background" }).click();
  await expect(page.getByLabel("Change background")).toBeAttached();

  const behind = page.locator('img.object-cover[src^="/art/profiles/"]');
  const column = page.locator("div:has(> img.object-cover) > div");
  await page.goto(`/user/${account.username}`);
  await expect(column).toHaveCSS("backdrop-filter", "none");
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByLabel("Blur it behind the text").check();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
  await expect(page.getByLabel("Blur it behind the text")).toBeChecked();
  await page.goto(`/user/${account.username}`);
  await expect(column).toHaveCSS("backdrop-filter", /blur/);

  for (const path of ["", "/library"]) {
    await page.goto(`/user/${account.username}${path}`);
    await expect(behind).toHaveJSProperty("naturalWidth", 1920);
    await expect(behind).toHaveJSProperty("naturalHeight", 1080);
    const box = (await behind.boundingBox())!;
    const window = page.viewportSize()!;
    expect(box.x).toBe(0);
    expect(box.width).toBeGreaterThanOrEqual(window.width - 20);
    expect(box.height).toBeGreaterThanOrEqual(window.height);
    // It stays where it is while the page moves over it.
    await page.mouse.wheel(0, 300);
    expect((await behind.boundingBox())!.y).toBe(0);
  }

  await page.goto("/settings/profile");
  await page.getByRole("button", { name: "Remove background" }).click();
  await expect(page.getByLabel("Choose background")).toBeAttached();
  await page.goto(`/user/${account.username}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(behind).toHaveCount(0);
});

test("what plays stays beside the name, however long that is", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Portishead", title: "Roads", ago: 600 }]);
  for (const [name, font] of [
    ["W".repeat(50), "standard"],
    ["A name of several words that go on and on for long", "mono"],
  ] as const) {
    await send(request, "PATCH", "/v1/me", account.token, {
      display_name: name,
      theme: { font, corners: "standard", texture: "none", cards: "standard" },
    });
    for (const width of [640, 768, 1023, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/user/${account.username}`);
      const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
      const card = (await page.locator("main header [aria-live] > *").first().boundingBox())!;
      expect(card.x, `${width} ${font}`).toBeGreaterThanOrEqual(title.x + title.width);
      expect(card.y, `${width} ${font}`).toBeLessThan(title.y + title.height + 120);
      expect(card.width).toBeGreaterThan(300);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide, `${width} ${font}`).toBeLessThanOrEqual(0);
    }
  }
});

test("a new picture is seen on the profile while it is cropped, and only saved when asked", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await send(request, "PATCH", "/v1/me", account.token, {
    accent: "banner",
    theme: { font: "serif", corners: "square", texture: "dots", cards: "outline" },
  });
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  // Red on the left half, blue on the right one.
  const halves = Buffer.from(
    await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(3000, 600);
      const draw = canvas.getContext("2d")!;
      draw.fillStyle = "#ff0000";
      draw.fillRect(0, 0, 1500, 600);
      draw.fillStyle = "#0000ff";
      draw.fillRect(1500, 0, 1500, 600);
      const blob = await canvas.convertToBlob();
      return [...new Uint8Array(await blob.arrayBuffer())];
    }),
  );
  await page
    .getByLabel("Choose banner")
    .setInputFiles({ name: "halves.png", mimeType: "image/png", buffer: halves });
  const dialog = page.getByRole("dialog", { name: "Crop your banner" });
  const shown = dialog.getByRole("figure", { name: "On your profile" });
  await expect(shown).toContainText(account.username);
  // The preview shows the same part as the frame above it, also after it moved.
  const part = (within: string) =>
    dialog
      .locator(`${within} canvas`)
      .last()
      .evaluate((canvas) => {
        const [picture, frame] = [canvas, canvas.parentElement!].map((node) =>
          node.getBoundingClientRect(),
        );
        return [
          Math.round(((frame!.x - picture!.x) / picture!.width) * 100),
          Math.round((frame!.width / picture!.width) * 100),
        ];
      });
  expect(await part("figure")).toEqual([0, 100]);
  // The rest is as in the theme.
  const profile = shown.locator(".themed");
  await expect(profile).toHaveCSS("font-family", /^ui-serif/);
  await expect(profile.locator(".card").first()).toHaveCSS("border-radius", "0px");
  await expect(profile.locator(".card").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const accent = () =>
    profile.getByText("All plays").evaluate((link) => {
      const [red, , blue] = getComputedStyle(link)
        .color.match(/[\d.]+/g)!
        .map(Number);
      return red! > blue! ? "red" : "blue";
    });
  await dialog.getByRole("slider", { name: "Zoom" }).fill("2");
  await dialog.getByRole("button", { name: /^Position/ }).focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => accent()).toBe("red");
  // The keys move the picture, so its right half comes into the frame.
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
  await expect.poll(() => part("figure")).toEqual([50, 50]);
  // The accent comes from the banner, so it goes from red to blue with it.
  await expect.poll(() => accent()).toBe("blue");
  expect(await part("button")).toEqual([50, 50]);

  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel("Choose banner")).toBeAttached();
});

test("leaving settings asks about what is not saved", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/account");
  await page.waitForLoadState("networkidle").catch(() => {});
  const settings = page.getByRole("navigation", { name: "Settings" });
  await settings.getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/settings\/profile$/);
  const warning = page.getByRole("dialog", { name: "Leave without saving?" });

  await page.getByLabel("Display name").fill("Ada");
  await settings.getByRole("link", { name: "Music" }).click();
  await warning.getByRole("button", { name: "Stay here" }).click();
  await expect(page).toHaveURL(/\/settings\/profile$/);
  await expect(page.getByLabel("Display name")).toHaveValue("Ada");

  await page.goBack().catch(() => {});
  await warning.getByRole("button", { name: "Leave without saving" }).click();
  await expect(page).toHaveURL(/\/settings\/account$/);

  await settings.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByLabel("Display name")).toHaveValue("");
  await page.getByLabel("Display name").fill("Ada");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
  await settings.getByRole("link", { name: "Music" }).click();
  await expect(page).toHaveURL(/\/settings\/players$/);
});

test("about me is formatted, and nothing in it can touch the page", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  await page.goto("/settings/profile");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "Write Markdown and HTML instead" }).click();
  await page.getByLabel("About me as Markdown").fill(
    `# Hello

**bold** <span style="color: gold; position: fixed">gold</span>

<script>alert(1)</script><img src="x" onerror="alert(2)">
<style>body { display: none }</style>
<div style="position: fixed; inset: 0; background: red">over everything</div>
<a href="javascript:alert(3)">trap</a>`,
  );
  await expect(page.locator(".about strong")).toHaveText("bold");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();

  await page.goto(`/user/${account.username}`);
  const about = page.locator(".about");
  await expect(about.getByRole("heading", { name: "Hello" })).toBeVisible();
  await expect(about.getByText("gold", { exact: true })).toHaveCSS("color", "rgb(255, 215, 0)");
  await expect(about.getByText("gold", { exact: true })).toHaveCSS("position", "static");
  await expect(about.getByText("over everything")).toHaveCSS("position", "static");
  await expect(about.locator("script, style, [onerror], [href^=javascript]")).toHaveCount(0);
  await about.getByText("trap").click();
  expect(dialogs).toEqual([]);
});

test("about me is written as it looks, and what the editor cannot show stays as it is", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  // The editor loads when it is about to show.
  const openEditor = async () => {
    await page.goto("/settings/profile");
    await page.getByRole("heading", { name: "About me" }).scrollIntoViewIfNeeded();
  };
  await openEditor();
  const text = page.getByRole("textbox", { name: "About me", exact: true });
  const tool = (name: string) =>
    page.getByRole("toolbar", { name: "Formatting" }).getByRole("button", { name, exact: true });
  const save = async () => {
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  };
  const stored = async () => {
    const answer = await send(request, "GET", `/v1/users/${account.username}`, account.token);
    return ((await answer.json()) as { about: string | null }).about;
  };

  await text.click();
  await tool("Large heading").click();
  await page.keyboard.type("Hello");
  await page.keyboard.press("Enter");
  await tool("Bold").click();
  await expect(tool("Bold")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.type("Shoegaze");
  await tool("Bold").click();
  await page.keyboard.type(" and <b>more</b>");
  await page.keyboard.press("Enter");
  await tool("List").click();
  await page.keyboard.type("one");
  await page.keyboard.press("Enter");
  await tool("Link").click();
  await page.getByLabel("Address of the link").fill("example.com");
  await page.keyboard.press("Enter");
  await save();

  await page.goto(`/user/${account.username}`);
  const about = page.locator(".about");
  await expect(about.getByRole("heading", { name: "Hello" })).toBeVisible();
  await expect(about.locator("strong")).toHaveText("Shoegaze");
  await expect(about.getByText("Shoegaze and <b>more</b>")).toBeVisible();
  await expect(about.getByRole("listitem")).toHaveText(["one", "example.com"]);
  await expect(about.getByRole("link")).toHaveAttribute("href", "https://example.com");

  // Opened again it is the same, with nothing to save.
  const before = await stored();
  await openEditor();
  await expect(text.locator("strong")).toHaveText("Shoegaze");
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  await text.click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type("!");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(text).not.toContainText("!");
  expect(await stored()).toBe(before);

  const table = '<div style="color:gold">gold</div>\n\n| a | b |\n|---|---|\n| 1 | 2 |';
  await send(request, "PATCH", "/v1/me", account.token, { about: table });
  await openEditor();
  await expect(page.getByLabel("About me as Markdown")).toHaveValue(table);
  await expect(page.getByRole("status").filter({ hasText: "only the Markdown" })).toBeVisible();
  await expect(text).toBeHidden();
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
});

test("a shout is left, answered and deleted", async ({ page, request }) => {
  const owner = await newAccount(request);
  const guest = await newAccount(request);
  await page.goto(`/user/${owner.username}`);
  await expect(page.getByText("to leave a shout")).toBeVisible();

  await signedIn(page, guest);
  await page.goto(`/user/${owner.username}`);
  await page.getByRole("button", { name: "Shout" }).click();
  await expect(page.getByRole("alert")).toHaveText("Fill this in");
  await page
    .getByLabel(`Shout at ${owner.username}`)
    .fill("+rep <b>great</b> **taste**\nsecond line");
  await page.getByRole("button", { name: "Shout" }).click();
  await expect(page.getByText("+rep <b>great</b> taste")).toBeVisible();
  await expect(page.locator(".about strong")).toHaveText("taste");
  await expect(page.getByLabel(`Shout at ${owner.username}`)).toHaveValue("");

  // Someone else sees no way to delete it.
  await page.context().clearCookies();
  await signedIn(page, await login(request, "ada"));
  await page.goto(`/user/${owner.username}/shouts`);
  await expect(page.getByText("+rep")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Delete the shout/ })).toHaveCount(0);

  await page.context().clearCookies();
  await signedIn(page, owner);
  await page.goto(`/user/${owner.username}/shouts`);
  await page.getByRole("button", { name: `Delete the shout by ${guest.username}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No shouts yet.")).toBeVisible();
});

test("shouts stay at the top, with or without a text about them", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 3600 }]);
  const wide = page.viewportSize()!.width >= 1024;
  for (const [about, beside] of [
    ["", "Last plays"],
    ["Hello", "About me"],
  ] as const) {
    await send(request, "PATCH", "/v1/me", account.token, { about });
    await page.goto(`/user/${account.username}`);
    const top = async (name: string) =>
      (await page.getByRole("heading", { name, exact: true }).boundingBox())!.y;
    const shouts = await top("Shouts");
    if (wide) expect(Math.abs(shouts - (await top(beside)))).toBeLessThan(4);
    else expect(shouts).toBeGreaterThan(await top(beside));
    expect(shouts).toBeLessThan(await top("Top artists"));
    await expect(page.getByRole("heading", { name: "Last plays" })).toHaveCount(1);
  }
});

test("the account menu leads to the profile and out", async ({ page, request }) => {
  const account = await newAccount(request);
  await send(request, "PATCH", "/v1/me", account.token, { display_name: "Menu Person" });
  await signedIn(page, account);
  await page.goto("/charts");
  const wide = (page.viewportSize()?.width ?? 0) >= 768;
  const menu = page.getByRole("button", { name: "Your account: Menu Person" });
  if (wide) {
    await menu.click();
    await page.getByRole("link", { name: "Edit profile" }).click();
    await expect(page).toHaveURL(/\/settings\/profile$/);
    await expect(page.getByRole("link", { name: "Edit profile" })).toBeHidden();
    // Leads on to the first page of settings.
    await menu.click();
    await page.locator("#user-menu").getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { name: "Account", level: 1 })).toBeVisible();
    await menu.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Sign out" })).toBeHidden();
    await menu.click();
  } else {
    await page.getByRole("link", { name: "Menu" }).click();
    await expect(page.getByRole("dialog").getByText("Menu Person")).toBeVisible();
  }
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("http://localhost:4173/");
  await expect(page.getByRole("link", { name: "Sign up" }).first()).toBeAttached();
});

test("Web Scrobbler can use the address that Players shows", async ({ page, request, browser }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto("/settings/players");
  const shown = await page.locator("code", { hasText: "/webscrobbler" }).innerText();
  await page.getByLabel("Player name").fill("Web Scrobbler");
  await page.getByRole("button", { name: "Create token" }).click();
  const token = await page.getByRole("status").locator("code").innerText();

  // From another origin, as an extension without rights on this address calls. The header that the
  // other pages here send would need a permission of its own.
  const elsewhere = await callbackServer();
  const context = await browser.newContext({ extraHTTPHeaders: {} });
  const extension = await context.newPage();
  await extension.goto(elsewhere.url);
  const answer = await extension.evaluate(
    async ([url, secret]) => {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          Authorization: `Token ${secret}`,
        },
        body: JSON.stringify({
          listen_type: "playing_now",
          payload: [
            {
              track_metadata: {
                artist_name: "FORTUNA 812",
                track_name: "Highway",
                release_name: "Highway",
                additional_info: { submission_client: "Web Scrobbler", duration: 124.5 },
              },
            },
          ],
        }),
      });
      return response.json() as Promise<unknown>;
    },
    [shown, token] as const,
  );
  expect(answer).toEqual({ status: "ok" });
  await context.close();
  elsewhere.close();
  await page.goto(`/user/${account.username}`);
  await expect(page.getByText("Listening now with Web Scrobbler")).toBeVisible();
});
