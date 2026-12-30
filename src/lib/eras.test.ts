import { expect, test } from "vite-plus/test";
import { daysOf, rangeOfEra } from "./eras.ts";

const at = (text: string) => Date.parse(text) / 1000;

test("an era has its last day to the end, also when the clock changes in it", () => {
  // Stockholm is an hour ahead of UTC in winter and two in summer.
  expect(rangeOfEra({ from: "2020-03-01", to: "2020-03-29" }, "Europe/Stockholm")).toEqual({
    from: at("2020-02-29T23:00:00Z"),
    to: at("2020-03-29T22:00:00Z"),
  });
  expect(rangeOfEra({ from: "2020-01-01", to: null }, "UTC")).toEqual({
    from: at("2020-01-01T00:00:00Z"),
  });
});

test("the days of an era are written as one, as a span or as still going on", () => {
  expect(daysOf({ from: "2020-01-05", to: "2020-01-05" })).toBe("Jan 5, 2020");
  expect(daysOf({ from: "2019-12-01", to: "2020-03-01" })).toBe("Dec 1, 2019 to Mar 1, 2020");
  expect(daysOf({ from: "2019-12-01", to: null })).toBe("Since Dec 1, 2019");
});
