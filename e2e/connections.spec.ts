import { createServer, type Server } from "node:http";
import { expect, newAccount, send, signedIn, test } from "./fixtures.ts";

let spotify: Server;
let refuse = false;
let limit = false;
const clientId = "0123456789abcdef0123456789abcdef";

test.beforeAll(async () => {
  spotify = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1:5997");
    if (url.pathname === "/authorize") {
      const back = new URL(url.searchParams.get("redirect_uri") ?? "");
      back.searchParams.set("state", url.searchParams.get("state") ?? "");
      if (refuse) back.searchParams.set("error", "access_denied");
      else back.searchParams.set("code", "c");
      response.writeHead(302, { location: back.href }).end();
      return;
    }
    if (limit && url.pathname === "/v1/me") {
      response.writeHead(429, { "retry-after": "60" }).end();
      return;
    }
    const answers: Record<string, unknown> = {
      "/api/token": { access_token: "a", refresh_token: "r", expires_in: 3600 },
      "/v1/me": {
        id: "ada-s",
        display_name: "Ada on Spotify",
        external_urls: { spotify: "https://open.spotify.com/user/ada-s" },
      },
      "/v1/me/player/recently-played": {
        items: [
          {
            played_at: new Date(Date.now() - 60_000).toISOString(),
            track: {
              name: "Roads",
              duration_ms: 303_000,
              artists: [{ name: "Portishead" }],
              album: { name: "Dummy", artists: [{ name: "Portishead" }] },
            },
          },
        ],
      },
    };
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(answers[url.pathname] ?? {}));
  });
  await new Promise<void>((resolve) => spotify.listen(5997, "127.0.0.1", resolve));
});
test.afterAll(() => {
  spotify.closeAllConnections();
  spotify.close();
});

test("a connected account scrobbles by itself and shows on the profile when asked to", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const answer = await send(request, "GET", "/v1/me/connections", account.token);
  const { services } = (await answer.json()) as { services: unknown[] };
  test.skip(services.length === 0, "femme has no key for connections");
  await signedIn(page, account);

  await page.goto("/settings/connections");
  await expect(page.getByText("http://localhost:4173/settings/connections/spotify")).toBeVisible();
  await page.getByLabel("Client ID").fill("not an id");
  await page.getByRole("button", { name: "Connect Spotify" }).click();
  await expect(page.getByText("It has 32 characters")).toBeVisible();
  await page.getByLabel("Client ID").fill(clientId);
  refuse = true;
  await page.getByRole("button", { name: "Connect Spotify" }).click();
  await expect(page.getByText("Spotify was not connected")).toBeVisible();
  refuse = false;
  await page.getByLabel("Client ID").fill(clientId);
  await page.getByRole("button", { name: "Connect Spotify" }).click();
  await expect(page.getByRole("link", { name: "Ada on Spotify" })).toBeVisible();
  await expect(page).not.toHaveURL(/code=/);

  const profile = `/user/${account.username}`;
  await page.goto(profile);
  await expect(page.getByRole("list", { name: "Connections" })).toHaveCount(0);
  await expect(async () => {
    await page.goto(profile);
    await expect(page.getByRole("link", { name: "Roads" }).first()).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 20_000 });

  await page.goto("/settings/connections");
  await page.getByLabel("Show it on my profile").check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Show it on my profile")).toBeChecked();
  await expect(page.getByLabel("Count what I play there")).toBeChecked();
  await page.goto(profile);
  await expect(page.getByRole("link", { name: "Ada on Spotify" })).toHaveAttribute(
    "href",
    "https://open.spotify.com/user/ada-s",
  );

  await page.goto("/settings/connections");
  await page.getByRole("button", { name: "Disconnect Spotify" }).click();
  await expect(page.getByRole("button", { name: "Connect Spotify" })).toBeVisible();
  await page.goto(profile);
  await expect(page.getByRole("link", { name: "Roads" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Ada on Spotify" })).toHaveCount(0);
});

test("while Spotify limits requests, people are told and not sent there", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  const account = await newAccount(request);
  const answer = await send(request, "GET", "/v1/me/connections", account.token);
  const { services } = (await answer.json()) as { services: unknown[] };
  test.skip(services.length === 0, "femme has no key for connections");
  await signedIn(page, account);
  await page.goto("/settings/connections");
  limit = true;
  await page.getByLabel("Client ID").fill(clientId);
  await page.getByRole("button", { name: "Connect Spotify" }).click();
  await expect(page.getByText("Spotify is not taking requests from your app")).toBeVisible();
  limit = false;
  await page.goto("/settings/connections");
  await page.getByLabel("Client ID").fill(clientId);
  await page.getByRole("button", { name: "Connect Spotify" }).click();
  await expect(page.getByText("Spotify is not taking requests from your app")).toBeVisible();
  // The shortest pause is a minute, and the next test needs it to be over.
  await expect(async () => {
    await page.getByRole("button", { name: "Connect Spotify" }).click();
    await expect(page.getByRole("link", { name: "Ada on Spotify" })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 90_000, intervals: [5000] });
});
