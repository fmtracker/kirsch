import { expect, newAccount, send, signedIn, test } from "./fixtures.ts";

test("a toast shows again for the same mistake, and goes away when dismissed", async ({ page }) => {
  await page.goto("/login");
  const toast = page.getByRole("alert");
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByLabel("Username").fill("ada");
    await page.getByLabel("Password", { exact: true }).fill("not the password");
    await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
    await expect(toast).toHaveText("Wrong username or password");
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(toast).toHaveCount(0);
  }
});

test("a toast over a dialog can be reached, and stays when the dialog closes", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  await send(request, "POST", `/v1/users/${account.username}/shouts`, account.token, {
    body: "hi",
  });
  await signedIn(page, account);
  await page.goto(`/user/${account.username}/shouts`);
  await page.route("**/api/shouts/*", (route) =>
    route.fulfill({ status: 503, json: { message: "Not now" } }),
  );
  await page.getByRole("button", { name: /^Delete the shout/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Not now");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the message stands on the page", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill("ada");
    await page.getByLabel("Password", { exact: true }).fill("not the password");
    await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
    // Playwright does not look into it, so this reads the page itself.
    await expect
      .poll(() => page.content())
      .toMatch(/<noscript>(?:(?!<\/noscript>)[^])*Wrong username or password/);
  });
});
