import { expect, test } from "vite-plus/test";
import { cellsOf } from "./roll.ts";

const glyphs = Array.from("0123456789");
const places = (text: string) =>
  Object.fromEntries(cellsOf(text, glyphs).map(({ key, sign }) => [key, sign]));

test("a digit keeps its name when the number gets longer", () => {
  expect(places("234")).toEqual({ "1:2": "2", "1:1": "3", "1:0": "4" });
  expect(places("1.234")).toEqual({ "1:3": "1", "1:3.": ".", "1:2": "2", "1:1": "3", "1:0": "4" });
});

test("a fraction does not move the ones", () => {
  expect(places("9,4K")).toEqual({ "1:0": "9", "1:0,": ",", "1:-1": "4", "2 K": "K" });
  expect(places("12K")).toEqual({ "1:1": "1", "1:0": "2", "2 K": "K" });
});

test("two numbers in one text do not share names", () => {
  expect(places("12 plays from 3 countries")).toEqual({
    "1:1": "1",
    "1:0": "2",
    "2  plays from ": " plays from ",
    "3:0": "3",
    "4  countries": " countries",
  });
});

test("digits are those of the reader's locale", () => {
  const arabic = Array.from("٠١٢٣٤٥٦٧٨٩");
  expect(cellsOf("١٬٢٣٤", arabic).map(({ digit }) => digit)).toEqual([1, -1, 2, 3, 4]);
});
