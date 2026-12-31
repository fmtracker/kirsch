import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test";
import { createFemme, FemmeError } from "./client.ts";

let seen: IncomingHttpHeaders = {};
const ada = {
  username: "ada",
  display_name: null,
  avatar: null,
  banner: null,
  background: null,
  background_blur: false,
  accent: null,
  banner_color: null,
  country: null,
  widget: {
    color: "cover",
    visualizer: "bars",
    background: "moving",
    cover: true,
    client: true,
    visibility: "everyone",
  },
  is_private: false,
  is_admin: false,
  role: null,
  created_at: 1,
  has_plays: true,
};
const server = createServer((request, response) => {
  seen = request.headers;
  const send = (status: number, body: unknown, headers: Record<string, string> = {}) => {
    response.writeHead(status, { "content-type": "application/json", ...headers });
    response.end(JSON.stringify(body));
  };
  if (request.url === "/v1/me") return send(200, ada);
  if (request.url === "/v1/me/tokens") {
    return send(
      429,
      { error: { code: "rate_limited", message: "slow down" } },
      { "retry-after": "7" },
    );
  }
  if (request.url === "/v1/me/apps") return send(200, { apps: [{ name: "secret name" }] });
  // Anything else never answers.
});
let baseUrl = "";

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const femme = (token: string | null = "t0ken", timeout = 10_000) =>
  createFemme({ baseUrl, token, address: "203.0.113.9", timeout });

test("sends the token and the visitor's address", async () => {
  expect(await femme().getMe()).toEqual(ada);
  expect(seen.authorization).toBe("Bearer t0ken");
  expect(seen["x-forwarded-for"]).toBe("203.0.113.9");
  await femme(null).getMe();
  expect(seen.authorization).toBeUndefined();
});

test("an error body keeps its status, message and wait", async () => {
  const error = await femme()
    .listTokens()
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(FemmeError);
  expect(error).toMatchObject({
    status: 429,
    code: "rate_limited",
    message: "slow down",
    retryAfter: 7,
  });
});

test("silence and a closed port are both unavailable", async () => {
  await expect(femme("t", 50).getProfile("ada")).rejects.toMatchObject({ status: 503 });
  const closed = createFemme({ baseUrl: "http://127.0.0.1:1", token: null, address: "::1" });
  await expect(closed.getMe()).rejects.toMatchObject({ status: 503, code: "unavailable" });
});

test("a visitor who leaves ends what is read for them alone", async () => {
  const visitor = new AbortController();
  const left = createFemme({
    baseUrl,
    token: null,
    address: "::1",
    timeout: 200,
    signal: visitor.signal,
  });
  const ended: string[] = [];
  const watch = (name: string, call: Promise<unknown>) =>
    expect(call)
      .rejects.toMatchObject({ status: 503 })
      .then(() => ended.push(name));
  const calls = [
    watch("chart", left.chart("artists", { days: 7, limit: 1 })),
    watch("follow", left.follow("ada")),
    watch("profile", left.getProfile("ada")),
  ];
  visitor.abort();
  await calls[2];
  // The chart is for others too, and a change is carried out. Here both only end by the time limit.
  expect(ended).toEqual(["profile"]);
  await Promise.all(calls);
});

test("a body of the wrong shape is refused and logged without its values", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(femme().listApps()).rejects.toMatchObject({ status: 502, code: "bad_response" });
  expect(log.mock.calls.flat().join(" ")).toContain("apps.0.id");
  expect(log.mock.calls.flat().join(" ")).not.toContain("secret name");
  log.mockRestore();
});
