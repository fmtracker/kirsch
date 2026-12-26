import { expect, newAccount, signedIn, test } from "./fixtures.ts";

test("a file is imported once however often it is sent", async ({ page, request }) => {
  await signedIn(page, await newAccount(request));
  await page.goto("/settings/import");
  const file = {
    name: "history.jsonl",
    mimeType: "application/x-ndjson",
    buffer: Buffer.from(
      [1, 2, 3]
        .map((i) =>
          JSON.stringify({
            artist: "Imported",
            title: `Song ${i}`,
            listened_at: 1_700_000_000 + i * 600,
          }),
        )
        .join("\n"),
    ),
  };
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(file);
  await expect(page.getByText("3 entries: 3 added, 0 duplicates")).toBeVisible({ timeout: 30_000 });
  await input.setInputFiles(file);
  await expect(page.getByText("3 entries: 0 added, 3 duplicates")).toBeVisible({ timeout: 30_000 });
});
