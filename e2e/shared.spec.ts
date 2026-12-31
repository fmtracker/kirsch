import { expect, newAccount, play, signedIn, test } from "./fixtures.ts";

test("a visitor sees what both play and what to hear next, and leaves a track on the wall", async ({
  page,
  request,
}) => {
  const [host, guest] = [await newAccount(request), await newAccount(request)];
  await play(request, host, [
    { artist: "Portishead", title: "Roads", album: "Dummy", ago: 9000 },
    { artist: "Burial", title: "Archangel", album: "Untrue", ago: 8000 },
    { artist: "Burial", title: "Archangel", album: "Untrue", ago: 7000 },
  ]);
  await play(request, guest, [{ artist: "Portishead", title: "Glory Box", ago: 6000 }]);
  const profile = `/user/${host.username}`;
  const shared = page.getByRole("region", { name: `You and ${host.username}` });

  // Neither the owner nor somebody signed out shares anything with the profile.
  await page.goto(profile);
  await expect(page.getByRole("heading", { name: "Last plays" })).toBeVisible();
  await expect(shared).toHaveCount(0);

  await signedIn(page, guest);
  await page.goto(profile);
  await expect(shared).toContainText("You both play 1 artist");
  await expect(shared.getByRole("listitem")).toHaveText(["Portishead"]);
  await expect(shared.getByRole("link", { name: "Archangel" })).toBeVisible();
  await expect(shared).toContainText("played it 2 times");

  // A track alone is enough of a shout.
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "Add a track" }).click();
  const popup = page.getByRole("dialog", { name: "Add a track" });
  await expect(popup.getByLabel("Find tracks to add")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(page.getByRole("button", { name: "Add a track" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByLabel("Find tracks to add").fill("Glory Box");
  await expect(popup.getByRole("button", { name: "Add Glory Box" }).first()).toBeVisible();
  // Its arrow stands on the edge that is next to the button, at the middle of the button.
  await expect
    .poll(() =>
      popup.evaluate((box) => {
        const button = document.querySelector(`[popovertarget="${box.id}"]`)!;
        const [at, to] = [box.getBoundingClientRect(), button.getBoundingClientRect()];
        const { left, top, width } = getComputedStyle(box, "::after");
        const x = at.x + parseFloat(left) + parseFloat(width) / 2;
        const y = at.y + parseFloat(top) + parseFloat(width) / 2;
        const edge = at.y > to.y ? at.top : at.bottom;
        return Math.abs(x - (to.x + to.width / 2)) < 3 && Math.abs(y - edge) < 3;
      }),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Add Glory Box" }).first().click();
  await expect(page.getByRole("button", { name: "Remove Glory Box" })).toBeVisible();
  await page.getByRole("button", { name: "Shout", exact: true }).click();
  const wall = page.getByRole("listitem").filter({ hasText: guest.username });
  await expect(wall.getByRole("link", { name: "Glory Box" })).toBeVisible();
  // The form is empty again, and nothing at all is no shout.
  await expect(page.getByRole("button", { name: "Remove Glory Box" })).toHaveCount(0);
  await page.getByRole("button", { name: "Shout", exact: true }).click();
  await expect(page.getByText("Fill this in")).toBeVisible();

  await page.getByRole("button", { name: "Add an album" }).click();
  await page.getByLabel("Find albums to add").fill("Untrue");
  await page.getByRole("button", { name: "Add Untrue" }).first().click();
  await page.getByLabel(`Shout at ${host.username}`).fill("Play this **next**");
  await page.getByRole("button", { name: "Shout", exact: true }).click();
  await expect(wall).toHaveCount(2);
  await expect(wall.first()).toContainText("Play this next");
  await expect(wall.first().getByRole("link", { name: "Untrue" })).toBeVisible();

  await signedIn(page, host);
  await page.goto(profile);
  await expect(wall).toHaveCount(2);
  await expect(shared).toHaveCount(0);
});
