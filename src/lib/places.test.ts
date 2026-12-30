import { expect, test } from "vite-plus/test";
import { destinations, fit, placesFor } from "./places.ts";

test("a place is found by the start of its words, also those it is not called by", () => {
  const places = destinations("ada", false);
  const found = (typed: string) => placesFor(places, typed).map((place) => place.href);
  expect(found("password")).toEqual(["/settings/account"]);
  expect(found("set the")).toEqual(["/settings/theme"]);
  expect(found("My Lib")).toEqual(["/user/ada/library"]);
  expect(found("ibrary")).toEqual([]);
  expect(found("admin")).toEqual([]);
  expect(placesFor(destinations(null, false), "settings")).toEqual([]);
});

test("a name fits best as a whole, whatever its case and accents", () => {
  expect(fit("Björk", "bjork")).toBe(0);
  expect(fit("Björk", "BJ")).toBe(1);
  expect(fit("Joanna Björk", "björk")).toBe(2);
});
