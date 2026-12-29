import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { type APIRequestContext, test as base, expect, type Page } from "@playwright/test";

export const femme = process.env.FEMME_API_URL ?? "http://127.0.0.1:5882";
export const password = "fmtracker-dev";

const randomAddress = () =>
  `10.${[0, 0, 0].map(() => 1 + Math.floor(Math.random() * 250)).join(".")}`;

export const test = base.extend<{ address: string }>({
  // Each test is its own visitor.
  // oxlint-disable-next-line no-empty-pattern -- Playwright reads the fixtures a test needs from the pattern.
  address: async ({}, use) => use(randomAddress()),
  extraHTTPHeaders: async ({ address }, use) => use({ "x-forwarded-for": address }),
});
export { expect };

export type Account = { username: string; token: string };

export async function send(
  request: APIRequestContext,
  method: string,
  path: string,
  token?: string,
  data?: unknown,
) {
  const response = await request.fetch(femme + path, {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    ...(data === undefined ? {} : { data }),
  });
  expect(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`).toBe(
    true,
  );
  return response;
}

export async function login(request: APIRequestContext, username: string): Promise<Account> {
  const response = await send(request, "POST", "/v1/auth/login", undefined, { username, password });
  return { username, token: ((await response.json()) as { token: string }).token };
}

/** A new account at femme, so that tests do not change each other's history. */
export async function newAccount(request: APIRequestContext): Promise<Account> {
  const username = `e2e_${Math.random().toString(36).slice(2, 10)}`;
  const response = await send(request, "POST", "/v1/auth/register", undefined, {
    username,
    password,
  });
  return { username, token: ((await response.json()) as { token: string }).token };
}

export async function play(
  request: APIRequestContext,
  account: Account,
  tracks: { artist: string; title: string; album?: string; ago: number }[],
) {
  const now = Math.floor(Date.now() / 1000);
  await send(request, "POST", "/v1/scrobbles", account.token, {
    scrobbles: tracks.map(({ ago, ...track }) => ({ ...track, listened_at: now - ago })),
  });
}

/** Signs the browser in without the form, which has its own test. */
export async function signedIn(page: Page, account: Account) {
  await page.context().addCookies([
    {
      name: "fmt_session",
      value: account.token,
      url: "http://localhost:4173",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

export async function signInThroughForm(page: Page, username: string) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/**
 * Chooses from a list. Playwright scrolls the page when what it clicks still moves, and then clicks
 * beside the list, which closes it. So this waits until the list has come in.
 */
export async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name }).click();
  const item = page.getByRole("option", { name: option, exact: true });
  await item.evaluate(async (node) => {
    const list = node.closest("[popover]")!;
    await Promise.all(list.getAnimations().map((animation) => animation.finished));
  });
  await item.click();
}

/** An app's address: remembers the first request sent to it. */
export async function callbackServer() {
  const { promise, resolve } = Promise.withResolvers<URL>();
  const server = createServer((request, response) => {
    response.end("back in the app");
    if (request.url?.startsWith("/cb")) resolve(new URL(request.url, "http://127.0.0.1"));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/cb`,
    arrived: promise,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
