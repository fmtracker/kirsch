import { expect, test } from "vite-plus/test";
import { duration, fileSize, listeningTime, ordinal, playedAt } from "./format.ts";

test("file sizes have the unit people know them by", () => {
  expect([524_288, 1_048_576, 2_621_440].map(fileSize)).toEqual(["512 KB", "1 MB", "2.5 MB"]);
});

test("listening time says how much of it is known", () => {
  expect(listeningTime(468 * 3_600_000, 0, 9000)).toEqual({
    before: "",
    value: 468,
    unit: "\u00a0h",
    note: null,
  });
  expect(listeningTime(468 * 3_600_000, 150_975, 158_532)).toEqual({
    before: "at least ",
    value: 468,
    unit: "\u00a0h",
    note: "Length unknown for 95% of plays",
  });
  expect(listeningTime(0, 12, 12)).toEqual({
    before: "",
    value: "Unknown",
    unit: "",
    note: "No play has a known length",
  });
  expect(listeningTime(0, 0, 0)).toEqual({
    before: "",
    value: 0,
    unit: "\u00a0min",
    note: null,
  });
});

test("places", () => {
  expect([1, 2, 3, 4, 11, 22, 113].map(ordinal)).toEqual([
    "1st",
    "2nd",
    "3rd",
    "4th",
    "11th",
    "22nd",
    "113th",
  ]);
});

test("lengths and times of plays", () => {
  expect(duration(225_000)).toBe("3:45");
  expect(duration(3_723_000)).toBe("1:02:03");
  const now = Date.parse("2026-03-10T12:00:00Z") / 1000;
  expect(playedAt(now - 30, now, "UTC")).toBe("just now");
  expect(playedAt(now - 7200, now, "UTC")).toBe("2 h ago");
  expect(playedAt(now - 3 * 86_400, now, "Asia/Tokyo")).toBe("Mar 7, 21:00");
  expect(playedAt(now - 400 * 86_400, now, "UTC")).toBe("Feb 3, 2025");
});
