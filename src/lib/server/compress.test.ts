import { brotliDecompressSync, createBrotliDecompress } from "node:zlib";
import { expect, test } from "vite-plus/test";
import { compressed } from "./compress.ts";

const asking = (headers: Record<string, string> = { "accept-encoding": "gzip, br" }) =>
  new Request("http://localhost/", { headers });
const page = (body: BodyInit, type = "text/html", more: Record<string, string> = {}) =>
  new Response(body, { headers: { "content-type": type, ...more } });

test("a page is compressed for whoever takes it", async () => {
  const text = "<p>Shoegaze</p>".repeat(500);
  const small = compressed(asking(), page(text, "text/html", { "content-length": "7500" }));
  expect(small.headers.get("content-encoding")).toBe("br");
  expect(small.headers.get("content-length")).toBeNull();
  expect(small.headers.get("vary")).toBe("accept-encoding");
  const bytes = Buffer.from(await small.arrayBuffer());
  expect(bytes.byteLength).toBeLessThan(200);
  expect(brotliDecompressSync(bytes).toString()).toBe(text);

  const whole = compressed(asking({}), page(text));
  expect(whole.headers.get("content-encoding")).toBeNull();
  expect(whole.headers.get("vary")).toBe("accept-encoding");
  expect(await whole.text()).toBe(text);
});

test("pictures, events and what the browser has stay as they are", () => {
  for (const response of [
    page("x", "image/png"),
    page("x", "text/event-stream"),
    page("x", "text/html", { "content-encoding": "gzip" }),
  ])
    expect(compressed(asking(), response)).toBe(response);
  const known = page("x", "text/html", { etag: '"1"' });
  const again = asking({ "accept-encoding": "br", "if-none-match": 'W/"1"' });
  expect(compressed(again, known)).toBe(known);
});

test("a streamed page arrives part by part, and stops when nobody reads it", async () => {
  let stopped = false;
  let send!: ReadableStreamDefaultController<Uint8Array>;
  const source = new ReadableStream<Uint8Array>({
    start: (controller) => void (send = controller),
    cancel: () => void (stopped = true),
  });
  const reader = compressed(asking(), page(source)).body!.getReader();
  const plain = createBrotliDecompress();
  const seen = new Promise((resolve) => plain.once("data", (part) => resolve(String(part))));
  send.enqueue(new TextEncoder().encode("first"));
  plain.write((await reader.read()).value);
  expect(await seen).toBe("first");
  await reader.cancel();
  await expect.poll(() => stopped).toBe(true);
});
