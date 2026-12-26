import { createHash, randomBytes } from "node:crypto";
import {
  callbackServer,
  expect,
  femme,
  newAccount,
  send,
  signedIn,
  signInThroughForm,
  test,
} from "./fixtures.ts";
import type { APIRequestContext } from "@playwright/test";

async function newApp(request: APIRequestContext, token: string, redirect: string) {
  const response = await send(request, "POST", "/v1/me/apps", token, {
    name: "E2E app",
    redirect_uris: [redirect],
  });
  return ((await response.json()) as { client_id: string }).client_id;
}

function authorizePath(client_id: string, redirect_uri: string, verifier: string) {
  const code_challenge = createHash("sha256").update(verifier).digest("base64url");
  return `/oauth/authorize?${new URLSearchParams({ client_id, redirect_uri, code_challenge, scope: "scrobble read:private", state: "s1" })}`;
}

test("an app gets a token that works once the visitor signs in and approves", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const app = await callbackServer();
  const client_id = await newApp(request, account.token, app.url);
  const verifier = randomBytes(32).toString("base64url");

  await page.goto(authorizePath(client_id, app.url, verifier));
  await expect(page).toHaveURL(/\/login\?next=/);
  await signInThroughForm(page, account.username);
  await expect(page.getByRole("heading", { name: "Allow E2E app?" })).toBeVisible();
  await expect(page.getByText("Add plays, love music and set your covers")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();

  const back = await app.arrived;
  app.close();
  expect(back.searchParams.get("state")).toBe("s1");
  const exchanged = await request.post(`${femme}/oauth/token`, {
    form: {
      grant_type: "authorization_code",
      client_id,
      code: back.searchParams.get("code")!,
      redirect_uri: app.url,
      code_verifier: verifier,
    },
  });
  expect(exchanged.status()).toBe(200);
  const { access_token } = (await exchanged.json()) as { access_token: string };
  const me = await send(request, "GET", "/v1/me", access_token);
  expect(await me.json()).toMatchObject({ username: account.username });
});

test("a denied app hears that it was denied", async ({ page, request }) => {
  const account = await newAccount(request);
  const app = await callbackServer();
  const client_id = await newApp(request, account.token, app.url);
  await signedIn(page, account);
  await page.goto(authorizePath(client_id, app.url, randomBytes(32).toString("base64url")));
  await page.getByRole("button", { name: "Deny" }).click();
  const back = await app.arrived;
  app.close();
  expect(back.searchParams.get("error")).toBe("access_denied");
  expect(back.searchParams.get("code")).toBeNull();
});

test("a device code is only approved by the button", async ({ page, request }) => {
  const account = await newAccount(request);
  const client_id = await newApp(request, account.token, "http://127.0.0.1:1/cb");
  const started = await request.post(`${femme}/oauth/device_authorization`, {
    form: { client_id, scope: "scrobble" },
  });
  const { device_code, user_code } = (await started.json()) as {
    device_code: string;
    user_code: string;
  };
  const poll = () =>
    request.post(`${femme}/oauth/token`, {
      form: { grant_type: "urn:ietf:params:oauth:grant-type:device_code", client_id, device_code },
    });

  await signedIn(page, account);
  await page.goto(`/oauth/device?user_code=${user_code}`);
  await expect(page.getByRole("heading", { name: "Connect E2E app?" })).toBeVisible();
  expect((await poll()).status()).toBe(400);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("You can close this tab.")).toBeVisible();
  // femme refuses polls that come closer together than its interval.
  await page.waitForTimeout(5500);
  expect((await poll()).status()).toBe(200);
});

test("a web player is told where it goes, with a warning over plain http", async ({
  page,
  request,
}) => {
  const account = await newAccount(request);
  const app = await callbackServer();
  await signedIn(page, account);
  await page.goto(`/connect/lastfm?${new URLSearchParams({ cb: app.url, api_key: "e2e-key" })}`);
  await expect(page.getByText(new URL(app.url).host, { exact: true })).toBeVisible();
  await expect(page.getByText("This address is plain http.")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  const back = await app.arrived;
  app.close();
  expect(back.searchParams.get("token")).toMatch(/^[0-9a-f]{32}$/);
});
