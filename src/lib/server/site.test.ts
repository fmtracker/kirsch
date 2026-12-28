import { expect, test } from "vite-plus/test";
import { builtIn, keepSite } from "./site.ts";

test("femme is asked once in ten seconds, and the last answer outlives its failures", async () => {
  let time = 0;
  let asked = 0;
  let answer = () => Promise.reject<typeof builtIn>(new Error("down"));
  const site = keepSite(
    () => {
      asked += 1;
      return answer();
    },
    () => time,
  );
  const names = async () => (await Promise.all([site(), site()])).map(({ name }) => name);

  expect(await names()).toEqual(["fmtracker", "fmtracker"]);
  expect(asked).toBe(1);

  answer = () => Promise.resolve({ ...builtIn, name: "one" });
  time = 9_999;
  expect(await names()).toEqual(["fmtracker", "fmtracker"]);
  time = 10_000;
  expect(await names()).toEqual(["one", "one"]);
  expect(asked).toBe(2);

  // The next answer is on its way, and nobody waits for it.
  const { promise, resolve } = Promise.withResolvers<typeof builtIn>();
  answer = () => promise;
  time = 20_000;
  expect(await names()).toEqual(["one", "one"]);
  resolve({ ...builtIn, name: "two" });
  await promise;
  expect(await names()).toEqual(["two", "two"]);

  answer = () => Promise.reject(new Error("down"));
  time = 30_000;
  await site();
  expect(await names()).toEqual(["two", "two"]);
  expect(asked).toBe(4);
});

test("the banner links to a path or a web address only", async () => {
  const linked = async (link: string) => {
    const banner = { text: "News", link, tone: "info" as const };
    return (await keepSite(() => Promise.resolve({ ...builtIn, banner }))()).banner?.link;
  };
  expect(await linked("/charts?days=7")).toBe("/charts?days=7");
  expect(await linked("https://example.com/news")).toBe("https://example.com/news");
  for (const bad of ["javascript:alert(1)", "//evil.com", "data:text/html,x", "https://", "news"])
    expect(await linked(bad)).toBe(null);
});
