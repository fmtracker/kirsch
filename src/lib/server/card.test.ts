import { readFileSync } from "node:fs";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { expect, test } from "vite-plus/test";
import { cardSvg } from "./card.ts";

const card = {
  name: "ada",
  label: "Listening now",
  title: "Lemon",
  artist: "米津玄師",
  playing: true,
  cover: null,
  accent: "#58bfff",
  theme: { font: "serif", corners: "round", texture: "none", cards: "outline" },
  address: "fm.example",
} as const;

test("a title cannot add markup to a card, nor break it", () => {
  const svg = cardSvg({ ...card, title: '</text><script>x</script>"&\u0000\ud800' });
  expect(svg).not.toContain("<script");
  expect(svg).toContain("&lt;/text&gt;&lt;script&gt;x&lt;/script&gt;&quot;&amp;</text>");
});

test("a card writes any script, and only moves while something plays", () => {
  expect(cardSvg(card)).toContain("米津玄師");
  expect(cardSvg(card)).toContain('class="bar"');
  expect(cardSvg({ ...card, playing: false })).not.toContain('class="bar"');
});

test("the renderer of the PNG draws the blurred cover of a glass card, inside its corners", async () => {
  await initWasm(readFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm"));
  const red = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="red"/></svg>',
  );
  const cover = `data:image/png;base64,${Buffer.from(red.render().asPng()).toString("base64")}`;
  const { pixels, width } = new Resvg(
    cardSvg({ ...card, cover, theme: { ...card.theme, cards: "glass" } }),
  ).render();
  const at = (x: number, y: number) => Array.from(pixels.slice((y * width + x) * 4).slice(0, 4));
  expect(at(420, 100)[0]).toBeGreaterThan(at(420, 100)[1]! + 40);
  expect(at(1, 1)).toEqual([0, 0, 0, 0]);
});
