import { expect, test } from "vite-plus/test";
import { moves, rankLines } from "./ranks.ts";

const list = (...ids: number[]) =>
  ids.map((id, index) => ({ id, name: `artist ${id}`, plays: 100 - index }));

test("a line holds the artist's place in each month it was there", () => {
  const lines = rankLines([list(1, 2), [], list(2, 3, 1)]);
  expect(lines.map((line) => line.id)).toEqual([2, 1, 3]);
  expect(lines[1]!.places).toEqual([
    { month: 0, rank: 1, plays: 100 },
    { month: 2, rank: 3, plays: 98 },
  ]);
});

test("moves cover both lists, with places from beyond the rows", () => {
  const changed = moves(list(1, 2, 3), list(3, 1, 4, 2), 2);
  expect(changed.map(({ id, before, now }) => [id, before, now])).toEqual([
    [3, 3, 1],
    [1, 1, 2],
    [2, 2, 4],
  ]);
});

test("an artist in only one of the lists has no other place", () => {
  expect(moves(list(1), list(2), 5).map(({ id, before, now }) => [id, before, now])).toEqual([
    [2, null, 1],
    [1, 1, null],
  ]);
});
