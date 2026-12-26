import { expect, test } from "vite-plus/test";
import { parseSpan, slidesOf, spanRange, spansSince, type Stats } from "./wrapped.ts";

test("reads a year or a month and nothing else", () => {
  expect(parseSpan("2026")).toEqual({ year: 2026, month: null });
  expect(parseSpan("2026-03")).toEqual({ year: 2026, month: 3 });
  expect(parseSpan("2026-13")).toBeNull();
  expect(parseSpan("2026-3")).toBeNull();
  expect(parseSpan("all")).toBeNull();
});

test("bounds a span by midnight in the viewer's zone", () => {
  // Buenos Aires is three hours behind UTC.
  expect(spanRange({ year: 2026, month: 12 }, "America/Argentina/Buenos_Aires")).toEqual({
    from: Date.parse("2026-12-01T03:00:00Z") / 1000,
    to: Date.parse("2027-01-01T03:00:00Z") / 1000,
  });
});

test("lists the months from the first play to today", () => {
  const at = (text: string) => Date.parse(text) / 1000;
  const spans = spansSince(at("2025-11-20T12:00:00Z"), at("2026-02-01T12:00:00Z"), "UTC");
  expect(spans.map((entry) => [entry.year.year, entry.months.map((m) => m.month)])).toEqual([
    [2026, [2, 1]],
    [2025, [12, 11]],
  ]);
});

const nothing: Stats = {
  plays: 0,
  artists: 0,
  albums: 0,
  tracks: 0,
  longestStreak: 0,
  topArtists: [],
  topTracks: [],
  topAlbums: [],
  genres: [],
  hours: Array.from({ length: 24 }, () => 0),
  buckets: [],
};

test("leaves out slides with nothing to say", () => {
  expect(slidesOf(nothing)).toEqual([]);
  const one = {
    ...nothing,
    plays: 3,
    topArtists: [{ id: 1, name: "A", plays: 3 }],
    buckets: [
      { bucket: "2026-01", plays: 1 },
      { bucket: "2026-02", plays: 2 },
    ],
  };
  const slides = slidesOf(one);
  expect(slides.map((slide) => slide.kind)).toEqual([
    "intro",
    "plays",
    "artist",
    "clock",
    "peak",
    "summary",
  ]);
  expect(slides[4]).toMatchObject({ bucket: "2026-02", plays: 2 });
});
