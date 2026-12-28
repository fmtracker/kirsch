import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

test.use({ timezoneId: "UTC" });

const today = () => new Date().toISOString().slice(0, 10);

test("days are picked in the calendar, by keyboard and by pointer", async ({ page, request }) => {
  const account = await newAccount(request);
  await play(request, account, [{ artist: "Burial", title: "Archangel", ago: 60 }]);
  await page.goto(`/user/${account.username}/library?from=2026-03-31`);
  const from = page.getByLabel("From", { exact: true });
  const button = page.getByRole("button", { name: "Choose a date: From" });

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Tuesday, March 31, 2026" })).toBeFocused();
  await page.keyboard.press("PageUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(from).toHaveValue("2026-03-01");
  await expect(button).toBeFocused();

  await button.click();
  await page.getByRole("button", { name: "Previous month" }).click();
  await page.getByRole("button", { name: "Tuesday, February 10, 2026" }).click();
  await expect(from).toHaveValue("2026-02-10");
  await page.getByRole("button", { name: "Show these days" }).click();
  await expect(page).toHaveURL(/from=2026-02-10/);
  await expect(page.getByRole("listitem").getByRole("link", { name: "Archangel" })).toBeVisible();
});

test("a play is added at a picked day and typed time", async ({ page, request }) => {
  const account = await newAccount(request);
  await signedIn(page, account);
  await page.goto(`/user/${account.username}/library`);
  await page.getByText("Add a play by hand").click();
  await page.getByRole("button", { name: "Add play" }).click();
  await expect(page.getByRole("alert")).toHaveText(["Fill this in", "Fill this in"]);
  await expect(page.getByLabel("Artist")).toBeFocused();

  await page.getByLabel("Artist").fill("Burial");
  await page.getByLabel("Track", { exact: true }).fill("Near Dark");
  await page.getByLabel("When", { exact: true }).fill("yesterday");
  await page.getByRole("button", { name: "Add play" }).click();
  await expect(page.getByRole("alert")).toHaveText("Write it as 2026-12-26 14:05");
  await page.getByLabel("When", { exact: true }).fill(`${today()} 00:01`);
  await page.getByRole("button", { name: "Add play" }).click();
  await expect(page.getByRole("listitem").getByRole("link", { name: "Near Dark" })).toBeVisible();
});

test("a list is chosen from by keyboard and by pointer", async ({ page, request }) => {
  await signedIn(page, await newAccount(request));
  await page.goto("/settings/corrections");
  const kind = page.getByRole("combobox", { name: "Kind" });
  const value = page.locator('input[name="kind"]');
  await kind.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(value).toHaveValue("artists");
  await expect(page.getByLabel("Artist title")).toHaveCount(0);
  await kind.click();
  await page.getByRole("option", { name: "Album" }).click();
  await expect(value).toHaveValue("albums");
  await kind.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(value).toHaveValue("albums");
});
