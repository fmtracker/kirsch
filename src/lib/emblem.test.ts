import { expect, test } from "vite-plus/test";
import { emblem } from "./emblem.ts";

const hours = Array.from({ length: 24 }, (_, hour) => (hour === 6 ? 40 : 1));
const genres = [
  { name: "trip hop", plays: 60 },
  { name: "ambient", plays: 40 },
];
const layers = (svg: string | null) => svg!.match(/hsl\(\d+ 62%/g)!;
/** How far the outermost layer reaches to the left and the right. */
const reach = (svg: string | null) => {
  const xs = [...svg!.match(/<path d="([^"]+)/)![1]!.matchAll(/[ML](-?[\d.]+) /g)].map((m) =>
    Number(m[1]),
  );
  return [Math.min(...xs), Math.max(...xs)] as const;
};

test("an emblem is the same each time, and a genre keeps its look when others come and go", () => {
  expect(emblem(genres, hours)).toBe(emblem(genres, hours));
  const [tripHop, ambient] = layers(emblem(genres, hours));
  expect(tripHop).not.toBe(ambient);
  expect(layers(emblem([genres[1]!], hours))).toEqual([ambient]);
});

test("an emblem reaches furthest at the hours with the most plays", () => {
  const [left, right] = reach(emblem([genres[0]!], hours));
  // 06:00 is on the right.
  expect(right).toBeGreaterThan(-left + 10);
  expect(right).toBeLessThanOrEqual(94);
});

test("without genres or plays there is no emblem", () => {
  expect(emblem([], hours)).toBeNull();
  expect(emblem(genres, Array(24).fill(0))).toBeNull();
});
