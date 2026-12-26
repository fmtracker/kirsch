import { describe, expect, test } from "vite-plus/test";
import {
  fillBuckets,
  instantOf,
  lastMonths,
  nextDay,
  parsePeriod,
  previousRange,
  rangeOf,
  sameDays,
} from "./period.ts";

const at = (iso: string) => Date.parse(iso) / 1000;
const bucket = (label: string, plays: number) => ({
  bucket: label,
  plays,
  listening_ms: 0,
  unknown_duration_plays: plays,
});
const shape = (list: { bucket: string; plays: number }[]) => list.map((b) => [b.bucket, b.plays]);

describe("fillBuckets", () => {
  test("fills days across the spring clock change without skipping or repeating one", () => {
    const filled = fillBuckets([bucket("2026-03-29", 4)], {
      from: at("2026-03-27T23:30:00+01:00"),
      to: at("2026-03-31T00:30:00+02:00"),
      timeZone: "Europe/Madrid",
      bucket: "day",
    });
    expect(shape(filled)).toEqual([
      ["2026-03-27", 0],
      ["2026-03-28", 0],
      ["2026-03-29", 4],
      ["2026-03-30", 0],
      ["2026-03-31", 0],
    ]);
  });

  test("starts weeks on Monday", () => {
    const filled = fillBuckets([bucket("2026-01-05", 2)], {
      from: at("2026-01-01T12:00:00Z"),
      to: at("2026-01-13T12:00:00Z"),
      timeZone: "UTC",
      bucket: "week",
    });
    expect(shape(filled)).toEqual([
      ["2025-12-29", 0],
      ["2026-01-05", 2],
      ["2026-01-12", 0],
    ]);
  });

  test("steps over months from any day of the month", () => {
    const filled = fillBuckets([], {
      from: at("2026-01-31T12:00:00Z"),
      to: at("2026-04-01T12:00:00Z"),
      timeZone: "UTC",
      bucket: "month",
    });
    expect(filled.map((b) => b.bucket)).toEqual(["2026-01", "2026-02", "2026-03", "2026-04"]);
    expect(filled.every((b) => b.plays === 0)).toBe(true);
  });
});

test("an unknown period is the fallback", () => {
  expect(parsePeriod("90d", "30d")).toBe("90d");
  expect(parsePeriod("91d", "30d")).toBe("30d");
  expect(parsePeriod(null, "all")).toBe("all");
});

test("ranges start on the full hour and the one before ends where this begins", () => {
  const now = at("2026-02-10T10:20:30Z");
  expect(rangeOf("7d", now)).toEqual({ from: at("2026-02-03T10:00:00Z") });
  expect(previousRange("7d", now)).toEqual({
    from: at("2026-01-27T10:00:00Z"),
    to: at("2026-02-03T10:00:00Z"),
  });
  expect(rangeOf("all", now)).toEqual({});
  expect(previousRange("all", now)).toBeNull();
});

test("months follow the calendar of the time zone, across a year and a clock change", () => {
  // Already January in Madrid.
  expect(lastMonths(2, at("2025-12-31T23:30:00Z"), "Europe/Madrid")).toEqual([
    { month: "2025-12", from: at("2025-11-30T23:00:00Z"), to: at("2025-12-31T23:00:00Z") },
    { month: "2026-01", from: at("2025-12-31T23:00:00Z"), to: at("2026-01-31T23:00:00Z") },
  ]);
  // The 31st must not skip February.
  const months = lastMonths(3, at("2026-03-31T12:00:00Z"), "Europe/Madrid");
  expect(months.map(({ month }) => month)).toEqual(["2026-01", "2026-02", "2026-03"]);
  expect(months[2]!.to).toBe(at("2026-03-31T22:00:00Z"));
});

test("this day in earlier years, back to the first play", () => {
  const now = at("2026-12-26T12:00:00Z");
  expect(sameDays(now, at("2024-12-27T12:00:00Z"), "Europe/Madrid")).toEqual([
    {
      years: 1,
      date: "2025-12-26",
      from: at("2025-12-25T23:00:00Z"),
      to: at("2025-12-26T23:00:00Z"),
    },
  ]);
  expect(sameDays(now, now - 3600, "UTC")).toEqual([]);
});

test("29 February only comes back in leap years", () => {
  const days = sameDays(at("2028-02-29T12:00:00Z"), at("2023-01-01T00:00:00Z"), "UTC");
  expect(days.map(({ date }) => date)).toEqual(["2024-02-29"]);
});

test("local times become instants on both sides of a clock change", () => {
  expect(instantOf("2026-03-29", "Europe/Madrid")).toBe(at("2026-03-29T00:00:00+01:00"));
  expect(instantOf("2026-03-30", "Europe/Madrid")).toBe(at("2026-03-30T00:00:00+02:00"));
  expect(instantOf("2026-10-25T12:30", "Europe/Madrid")).toBe(at("2026-10-25T12:30:00+01:00"));
  expect(instantOf("2026-01-01T09:00", "Asia/Kolkata")).toBe(at("2026-01-01T09:00:00+05:30"));
  expect(instantOf("2026-01-01 09:00", "UTC")).toBe(at("2026-01-01T09:00:00Z"));
  expect(instantOf("yesterday", "UTC")).toBeNull();
  expect(nextDay("2026-02-28")).toBe("2026-03-01");
});
