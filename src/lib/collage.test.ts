import { expect, test } from "vite-plus/test";
import { sideOf } from "./collage.ts";

test("a collage is always a full square", () => {
  expect([0, 1, 3, 4, 8, 9, 20].map(sideOf)).toEqual([0, 1, 1, 2, 2, 3, 3]);
});
