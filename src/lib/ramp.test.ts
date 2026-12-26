import { expect, test } from "vite-plus/test";
import { rampPosition, rampTicks } from "./ramp.ts";

test("each tenfold is one equal step of the ramp", () => {
  expect(rampPosition(1, 10_000)).toBe(0);
  expect(rampPosition(100, 10_000)).toBeCloseTo(0.5);
  expect(rampPosition(10_000, 10_000)).toBe(1);
});

test("a single play is the top of its ramp", () => {
  expect(rampPosition(1, 1)).toBe(1);
  expect(rampTicks(1)).toEqual([1]);
});

test("a power of ten close to the most gives way to it", () => {
  expect(rampTicks(10_849)).toEqual([1, 10, 100, 1000, 10_849]);
  expect(rampTicks(5)).toEqual([1, 5]);
});
