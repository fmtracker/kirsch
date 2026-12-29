import { expect, test } from "vite-plus/test";
import { layoutOf } from "./blocks.ts";

test("a profile nobody arranged has the last plays up in place of a missing text", () => {
  const order = (hasAbout: boolean) => layoutOf(null, hasAbout).map((block) => block.type);
  expect(order(true).slice(2, 4)).toEqual(["about", "shouts"]);
  expect(order(true).at(-1)).toBe("plays");
  expect(order(false).slice(2, 4)).toEqual(["plays", "shouts"]);
  expect(order(false).at(-1)).toBe("clock");
});

test("blocks and widths this site does not know are left out", () => {
  const stored = [
    { type: "shouts", width: "narrow", visibility: "everyone" as const },
    { type: "hologram", width: "full", visibility: "everyone" as const },
    { type: "constructor", width: "full", visibility: "everyone" as const },
    { type: "shelf", width: "huge", visibility: "everyone" as const },
  ];
  expect(layoutOf(stored, true)).toEqual([
    { type: "shouts", width: "narrow", visibility: "everyone" as const },
  ]);
});
