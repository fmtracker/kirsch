import { expect, test } from "vite-plus/test";
import { accentStyle, fromHsv, isColor, mix, readable, standingOut, toHsv } from "./accent.ts";

const image = (...parts: [count: number, r: number, g: number, b: number, a?: number][]) =>
  parts.flatMap(([count, r, g, b, a = 255]) =>
    Array.from({ length: count }, () => [r, g, b, a]).flat(),
  );

test("any colour but pure black and white can be chosen", () => {
  for (const good of ["#58bfff", "#000001", "#FFFFFE"]) expect(isColor(good)).toBe(true);
  for (const bad of ["#000000", "#ffffff", "#FFFFFF", "#fff", "red", "", "#58bfff;"])
    expect(isColor(bad)).toBe(false);
});

test("a dark colour becomes light enough to read, and a light one stays", () => {
  expect(readable("#58bfff")).toBe("#58bfff");
  expect(readable("#ffe169")).toBe("#ffe169");
  expect(readable("#000001")).toBe("#8a8a8a");
  const blue = toHsv(readable("#0000ff"));
  expect(blue.h).toBe(240);
  expect(blue.v).toBe(100);
});

test("the site's own colours stay without an accent", () => {
  expect(accentStyle(null)).toBeUndefined();
  expect(accentStyle("#ff8040")).toBe("--color-accent: #ff8040; --color-slate: #381c0e");
});

test("colours survive the sliders", () => {
  expect(toHsv("#ff8000")).toEqual({ h: 30, s: 100, v: 100 });
  expect(fromHsv({ h: 30, s: 100, v: 100 })).toBe("#ff8000");
  expect(fromHsv({ h: 360, s: 100, v: 100 })).toBe("#ff0000");
  expect(fromHsv({ h: 200, s: 0, v: 50 })).toBe("#808080");
  expect(mix("#ffffff", "#000000", 0.5)).toBe("#808080");
});

test("the colour that stands out wins over a larger dull area", () => {
  const { h } = toHsv(standingOut(image([80, 40, 44, 48], [20, 220, 30, 60])));
  expect(h).toBeGreaterThan(340);
  // Dark, but clearly blue: bright enough to use.
  expect(toHsv(standingOut(image([10, 10, 20, 90])))).toMatchObject({ h: 233, v: 90 });
});

test("a picture without colours gives a light grey", () => {
  const grey = image([5, 0, 0, 0], [5, 128, 128, 128], [5, 255, 255, 255], [9, 255, 0, 0, 0]);
  expect(standingOut(grey)).toBe("#cfcfd3");
  expect(standingOut([])).toBe("#cfcfd3");
});
