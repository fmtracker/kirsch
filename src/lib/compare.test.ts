import { expect, test } from "vite-plus/test";
import { compare } from "./compare.ts";

const item = (id: number, name: string, plays: number) => ({
  id,
  name,
  plays,
  listening_ms: 0,
  unknown_duration_plays: 0,
});

test("shared artists are ordered by how much they matter to both", () => {
  const heavy = [item(1, "Burial", 9000), item(2, "Björk", 900), item(3, "Slowdive", 100)];
  const light = [item(2, "Björk", 50), item(4, "Talk Talk", 40), item(1, "Burial", 10)];
  const { shared, only } = compare(heavy, light);
  expect(shared).toEqual([
    { id: 1, name: "Burial", plays: [9000, 10] },
    { id: 2, name: "Björk", plays: [900, 50] },
  ]);
  expect(only.map((items) => items.map((artist) => artist.name))).toEqual([
    ["Slowdive"],
    ["Talk Talk"],
  ]);
});

test("two people without anything in common, or without plays", () => {
  expect(compare([item(1, "Burial", 5)], [item(2, "Björk", 5)]).shared).toEqual([]);
  expect(compare([], [])).toEqual({ shared: [], only: [[], []] });
});
