import type { APIRequestContext } from "@playwright/test";
import { expect, login, newAccount, password, send, test } from "./fixtures.ts";

const admin = process.env.E2E_ADMIN;
test.skip(!admin, "E2E_ADMIN names no admin");

async function resetLink(request: APIRequestContext, username: string) {
  const { token } = await login(request, admin!);
  const answer = await send(request, "POST", `/v1/admin/users/${username}/reset`, token);
  return `/reset/${((await answer.json()) as { token: string }).token}`;
}

test("a reset link sets a new password once, and its address goes nowhere", async ({
  page,
  request,
}) => {
  const { username } = await newAccount(request);
  const link = await resetLink(request, username);
  const next = `${password}-next`;

  const answer = await page.goto(link);
  expect(answer?.headers()["referrer-policy"]).toBe("no-referrer");
  expect(answer?.headers()["x-robots-tag"]).toBe("noindex");
  // Before the page's script runs, the form would go without it and be refused.
  await page.waitForLoadState("networkidle");
  const first = page.getByLabel("New password", { exact: true });
  const again = page.getByLabel("New password again");
  await first.fill(next);
  await again.fill(`${next}!`);
  await page.getByRole("button", { name: "Set password" }).click();
  await expect(page.getByRole("alert")).toHaveText("The two passwords are not the same");
  await first.fill(next);
  await again.fill(next);
  await page.getByRole("button", { name: "Set password" }).click();
  await expect(page).toHaveURL(/\/login\?reset=1$/);
  await expect(page.getByText("Your new password is set")).toBeVisible();

  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(next);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/home$/);

  await page.goto(link);
  await page.waitForLoadState("networkidle");
  await first.fill(password);
  await again.fill(password);
  await page.getByRole("button", { name: "Set password" }).click();
  await expect(page.getByRole("alert")).toContainText("This link was used already or is too old");
});

test("a reset link works without JavaScript", async ({ browser, request }) => {
  const { username } = await newAccount(request);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(await resetLink(request, username));
  await page.getByLabel("New password", { exact: true }).fill(`${password}-next`);
  await page.getByLabel("New password again").fill(`${password}-next`);
  await page.getByRole("button", { name: "Set password" }).click();
  await expect(page).toHaveURL(/\/login\?reset=1$/);
  await context.close();
});

test("closed sign-ups are explained, and nothing leads to them", async ({ page, request }) => {
  test.setTimeout(120_000);
  const { token } = await login(request, admin!);
  const settings = await send(request, "GET", "/v1/admin/settings", token);
  const { items } = (await settings.json()) as {
    items: { key: string; value: unknown; default: unknown }[];
  };
  const before = items.find(({ key }) => key === "sign_ups")!;
  const change = (sign_ups: unknown) =>
    send(request, "PATCH", "/v1/admin/settings", token, { changes: { sign_ups } });
  // The site keeps its settings for ten seconds, and then shows them once more while it asks.
  const registerShows = (heading: string) =>
    expect(async () => {
      await page.goto("/register");
      await expect(page.getByRole("heading", { name: heading })).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 40_000 });

  try {
    await change(false);
    await registerShows("Sign-ups are closed");
    await expect(page.getByLabel("Username")).toHaveCount(0);
    for (const path of ["/", "/login", "/register"]) {
      await page.goto(path);
      await expect(page.locator('a[href^="/register"]')).toHaveCount(0);
    }
  } finally {
    await change(before.value === before.default ? null : before.value);
  }
  // Later tests register through the form.
  if (before.value) await registerShows("Create an account");
});
