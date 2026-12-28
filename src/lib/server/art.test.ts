import { expect, test } from "vite-plus/test";
import { ArtStore, type Picture } from "./art.ts";

const picture = (size = 10, placeholder = false): Picture => ({
  body: new Uint8Array(size),
  type: "image/jpeg",
  placeholder,
});

test("never more than six loads at once, and all of them finish", async () => {
  const store = new ArtStore();
  let running = 0;
  let most = 0;
  const load = async () => {
    most = Math.max(most, ++running);
    await new Promise((resolve) => setTimeout(resolve, 2));
    running -= 1;
    return picture();
  };
  const all = await Promise.all(Array.from({ length: 40 }, (_, i) => store.get(`k${i}`, load)));
  expect(all).toHaveLength(40);
  expect(most).toBe(6);
});

test("two requests for one picture share a load, and a failed load is not kept", async () => {
  const store = new ArtStore();
  let loads = 0;
  const load = async () => {
    loads += 1;
    return picture();
  };
  await Promise.all([store.get("a", load), store.get("a", load)]);
  await store.get("a", load);
  expect(loads).toBe(1);

  await expect(store.get("b", () => Promise.reject(new Error("down")))).rejects.toThrow("down");
  await store.get("b", load);
  expect(loads).toBe(2);
});

test("the least recently used picture goes when the cache is full", async () => {
  const store = new ArtStore({ maxBytes: 25 });
  const loads: string[] = [];
  const get = (key: string) =>
    store.get(key, async () => {
      loads.push(key);
      return picture();
    });
  await get("a");
  await get("b");
  await get("a");
  await get("c");
  await get("a");
  await get("b");
  expect(loads).toEqual(["a", "b", "c", "b"]);
});

test("a placeholder is kept five minutes and art a day", async () => {
  let now = 0;
  const store = new ArtStore({ now: () => now });
  let loads = 0;
  const get = (key: string, placeholder: boolean) =>
    store.get(key, async () => {
      loads += 1;
      return picture(10, placeholder);
    });
  await get("missing", true);
  await get("real", false);
  now = 299_000;
  await get("missing", true);
  expect(loads).toBe(2);
  now = 301_000;
  await get("missing", true);
  await get("real", false);
  expect(loads).toBe(3);
  now = 86_400_001;
  await get("real", false);
  expect(loads).toBe(4);
});

test("a picture that was changed is loaded again", async () => {
  const store = new ArtStore();
  let loads = 0;
  const get = () =>
    store.get("a", async () => {
      loads += 1;
      return picture();
    });
  await get();
  store.forget("a");
  await get();
  expect(loads).toBe(2);
});
