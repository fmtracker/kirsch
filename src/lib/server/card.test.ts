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
