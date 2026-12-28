import { expect, femme, password, signInThroughForm, test } from "./fixtures.ts";

test("register, connect a player, send a play and see it", async ({ page, request }) => {
  const username = `e2e_${Math.random().toString(36).slice(2, 10)}`;
  await page.goto("/register");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/settings\/players\?welcome=1$/);
  await expect(
    page.getByRole("link", { name: "Connect a player to start counting" }),
  ).toBeVisible();

  await page.getByLabel("Player name").fill("e2e phone");
  await page.getByRole("button", { name: "Create token" }).click();
  await expect(page.getByText("it is not shown again")).toBeVisible();
  const token = await page.getByRole("status").locator("code").innerText();

  const sent = await request.post(`${femme}/1/submit-listens`, {
    headers: { authorization: `Token ${token}` },
    data: {
      listen_type: "single",
      payload: [
        {
          listened_at: Math.floor(Date.now() / 1000) - 300,
          track_metadata: { artist_name: "Portishead", track_name: "Roads" },
        },
      ],
    },
  });
  expect(sent.ok()).toBe(true);

  await page.goto(`/user/${username}/library`);
  await expect(
    page.getByRole("listitem").getByRole("link", { name: "Roads", exact: true }),
  ).toBeVisible();
});

test("a wrong password says so, and another site is never where sign-in leads", async ({
  page,
}) => {
  await page.goto("/login?next=//evil.com");
  await page.getByLabel("Username").fill("ada");
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong username or password");
  await expect(page.getByLabel("Username")).toHaveValue("ada");
  await expect(page.getByLabel("Password")).toHaveValue("");

  await signInThroughForm(page, "ada");
  await expect(page).toHaveURL("http://localhost:4173/home");
});
