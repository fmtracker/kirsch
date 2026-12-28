import { expect, test } from "vite-plus/test";
import { previewSvg } from "./svg.ts";

const base = {
  label: "Listening on fmtracker",
  title: "elis",
  plays: 1,
  artists: [],
  face: null,
  accent: "#58bfff",
  address: "music.example",
};

test("names the font cannot write are left out, and the others keep their places", () => {
  const svg = previewSvg({ ...base, artists: ["Björk", "米津玄師", "КОНЕЦ", "🔥", "Łódź"] });
  const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1]);
  expect(texts).toEqual([
    "Listening on fmtracker",
    "elis",
    "Top artists",
    "1",
    "Björk",
    "3",
    "КОНЕЦ",
    "5",
    "Łódź",
    "1 play",
    "music.example",
  ]);
});

test("a name cannot add markup, and one with control characters is left out", () => {
  const svg = previewSvg({ ...base, artists: ['</text><image href="x"/>', "a\u0000b", "R&B"] });
  expect(svg).not.toContain("<image");
  expect(svg).not.toContain("\u0000");
  expect(svg).toContain("R&amp;B");
});
