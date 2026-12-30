import { expect, newAccount, play, send, signedIn, test } from "./fixtures.ts";

test("a name shows a card about the person, until the pointer leaves", async ({
  page,
  request,
}, info) => {
  test.skip(info.project.name === "phone", "a finger cannot hover");
  const [owner, guest, visitor] = [
    await newAccount(request),
    await newAccount(request),
    await newAccount(request),
  ];
  await play(request, guest, [
    { artist: "Burial", title: "Archangel", ago: 3600 },
    { artist: "Portishead", title: "Roads", ago: 7200 },
  ]);
  await send(request, "PATCH", "/v1/me", guest.token, { display_name: "Guest of honour" });
  await send(request, "PUT", `/v1/me/following/${visitor.username}`, guest.token);
  await send(request, "POST", `/v1/users/${owner.username}/shouts`, guest.token, { body: "hi" });
  await signedIn(page, visitor);
  await page.goto(`/user/${owner.username}/shouts`);
  await page.waitForLoadState("networkidle").catch(() => {});

  const card = page.getByTestId("person-card");
  const name = page.locator("main").getByRole("link", { name: "Guest of honour" });
  await expect(card).toBeHidden();
  await name.hover();
  await expect(card).toBeVisible();
  await expect(card).toContainText(`@${guest.username}`);
  // Below the avatar, as on the profile.
  const avatar = (await card.locator("[data-person]").boundingBox())!;
  const title = (await card.getByText("Guest of honour", { exact: true }).first().boundingBox())!;
  expect(title.y).toBeGreaterThanOrEqual(avatar.y + avatar.height);
  expect(Math.abs(title.x - avatar.x)).toBeLessThan(1);
  await expect(card).toContainText("2 plays");
  await expect(card).toContainText(/Burial, Portishead|Portishead, Burial/);
  await card.hover();
  await page.waitForTimeout(400);
  await expect(card).toBeVisible();

  const button = card.getByRole("button", { name: "Guest of honour" });
  await expect(button).toHaveText("Follow back");
  await expect(card).toContainText("0 followers");
  await button.click();
  await expect(button.getByText("Friends")).toBeVisible();
  await expect(card).toContainText("1 follower");
  await page.waitForTimeout(400);
  await expect(card).toBeVisible();
  await page.mouse.move(2, 400);
  await expect(card).toBeHidden();

  // Only passing by opens nothing.
  await name.hover();
  await page.mouse.move(2, 400);
  await page.waitForTimeout(700);
  await expect(card).toBeHidden();

  await page.locator(`main [data-person="${guest.username}"]`).hover();
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();

  // The keyboard gets there too, and the click still opens the profile.
  await page.mouse.move(2, 400);
  await page.getByRole("button", { name: "Shout", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(name).toBeFocused();
  await expect(card).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button).toHaveText("Follow back");
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(name).toBeFocused();
  await name.click();
  await expect(page).toHaveURL(new RegExp(`/user/${guest.username}$`));
  await expect(card).toBeHidden();
});

test("someone private has no card", async ({ page, request }, info) => {
  test.skip(info.project.name === "phone", "a finger cannot hover");
  const account = await newAccount(request);
  await send(request, "PATCH", "/v1/me", account.token, { is_private: true });
  const answer = await page.request.get(`/api/people/${account.username}`);
  expect(answer.status()).toBe(404);
  expect(await answer.text()).not.toContain("plays");
});

test("Escape goes back to the name while the card is still following", async ({
  page,
  request,
}, info) => {
  test.skip(info.project.name === "phone", "a finger has no Escape");
  const [owner, guest, visitor] = [
    await newAccount(request),
    await newAccount(request),
    await newAccount(request),
  ];
  await send(request, "POST", `/v1/users/${owner.username}/shouts`, guest.token, { body: "hi" });
  await signedIn(page, visitor);
  let asked = 0;
  await page.route("**/api/following/**", async (route) => {
    asked += 1;
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await page.goto(`/user/${owner.username}/shouts`);
  await page.waitForLoadState("networkidle").catch(() => {});

  const card = page.getByTestId("person-card");
  const name = page.locator("main").getByRole("link", { name: guest.username }).last();
  await page.getByRole("button", { name: "Shout", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(card).toBeVisible();
  await page.keyboard.press("Tab");
  // A second press does not ask again.
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(name).toBeFocused();
  await page.waitForTimeout(900);
  await expect(name).toBeFocused();
  expect(asked).toBe(1);
});
