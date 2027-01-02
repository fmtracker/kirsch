import { expect, test } from "vite-plus/test";
import { compared, replayed, rising } from "./chart.ts";

const item = (id: number, plays: number, listeners = 1) => ({ id, plays, listeners });

test("plays before come from the chart of twice the days", () => {
  const now = [item(1, 10), item(2, 5), item(3, 4), item(4, 6)];
  const longer = [item(1, 13), item(2, 5), item(4, 5)];
  expect(compared(now, longer).map(({ before }) => before)).toEqual([3, 0, null, 0]);
});

test("only what gained plays rises, and what is not known does not", () => {
  const items = [
    { ...item(1, 10), before: 8 },
    { ...item(2, 9), before: 0 },
    { ...item(3, 50), before: null },
    { ...item(4, 5), before: 5 },
    { ...item(5, 2), before: 7 },
  ];
  expect(rising(items, 5).map(({ id, gain }) => [id, gain])).toEqual([
    [2, 9],
    [1, 2],
  ]);
  expect(rising(items, 1)).toHaveLength(1);
});

test("replayed goes by plays of each listener, of at least two", () => {
  const items = [item(1, 90, 1), item(2, 10, 4), item(3, 12, 2), item(4, 3, 3)];
  expect(replayed(items, 5).map(({ id, each }) => [id, each])).toEqual([
    [3, 6],
    [2, 2.5],
  ]);
});
