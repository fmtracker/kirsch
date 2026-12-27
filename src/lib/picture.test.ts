import { expect, test } from "vite-plus/test";
import { cropAround } from "./picture.ts";

test("a crop has the shape of its kind and stays in the image", () => {
  const wide = { width: 900, height: 300 };
  const middle = { x: 450, y: 150 };
  expect(cropAround(wide, "avatar", 1, middle)).toEqual({ x: 300, y: 0, width: 300, height: 300 });
  expect(cropAround(wide, "banner", 1, middle)).toEqual({ x: 0, y: 37.5, width: 900, height: 225 });
  expect(cropAround(wide, "avatar", 2, { x: 5000, y: -10 })).toEqual({
    x: 750,
    y: 0,
    width: 150,
    height: 150,
  });
});
