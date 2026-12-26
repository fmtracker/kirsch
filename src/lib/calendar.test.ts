import { expect, test } from "vite-plus/test";
import { addDays, addMonths, dateIn, weekday, weeksOf } from "./calendar.ts";

test("only dates that exist are read", () => {
  expect(dateIn("2026-12-26 14:05")).toBe("2026-12-26");
  expect(["", "26/12/2026", "2026-13-01", "2026-02-31"].map(dateIn)).toEqual([
    null,
    null,
    null,
    null,
  ]);
});

test("moving by days and months stays on the calendar", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
  expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  expect(addMonths("2028-02-29", 12)).toBe("2029-02-28");
});

test("a month is shown in whole weeks from Monday", () => {
  const weeks = weeksOf("2026-12-26");
  expect([weeks.length, weeks[0]![0], weeks.at(-1)![6]]).toEqual([5, "2026-11-30", "2027-01-03"]);
  // February 2027 starts on a Monday and fills four weeks exactly.
  expect(weeksOf("2027-02-10")).toHaveLength(4);
  expect(weekday("2026-12-26")).toBe(5);
});
