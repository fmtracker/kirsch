import { beforeEach, expect, test, vi } from "vite-plus/test";

const directory = {
  familyMetadataList: [
    { family: "Playfair Display", classifications: ["Display"] },
    { family: "Buda", classifications: [] },
    { family: "Libre Barcode 39", classifications: ["Symbols", "Display"] },
  ],
};
const css =
  "@font-face { font-family: 'Playfair Display'; src: url(https://fonts.gstatic.com/s/playfairdisplay/v40/a-B_c.0.woff2) format('woff2'); }";
let asked: string[];
let down: boolean;

async function load() {
  vi.resetModules();
  return import("./fonts.ts");
}

beforeEach(() => {
  asked = [];
  down = false;
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    if (url.includes("/metadata/"))
      return down ? new Response(null, { status: 500 }) : Response.json(directory);
    if (url.includes("/css2"))
      return new Response(css, { status: url.includes("Nope") ? 400 : 200 });
    return new Response("font");
  });
});

test("a font is found however it is written, but not one that nobody can read", async () => {
  const { findFont } = await load();
  expect(await findFont("  playfair   DISPLAY ")).toBe("Playfair Display");
  expect(await findFont("Libre Barcode 39")).toBeNull();
  expect(await findFont("Comic Sans")).toBeNull();
  expect(asked).toHaveLength(1);
});

test("a stylesheet names no address of Google, and is asked for once", async () => {
  const { fontStyle } = await load();
  const [style] = await Promise.all([fontStyle("Playfair Display"), fontStyle("Playfair Display")]);
  const text = new TextDecoder().decode(style!);
  expect(text).toContain("url(/fonts/s/playfairdisplay/v40/a-B_c.0.woff2)");
  expect(text).not.toContain("https:");
  expect(asked.filter((url) => url.includes("css2"))).toHaveLength(1);
  expect(await fontStyle("Libre Barcode 39")).toBeNull();
});

test("a font still shows while the list of all fonts is gone", async () => {
  down = true;
  const { findFont, fontStyle } = await load();
  expect(await fontStyle("Buda")).not.toBeNull();
  expect(await fontStyle("Nope")).toBeNull();
  await expect(findFont("Buda")).rejects.toThrow("Google Fonts");
});

test("only files of fonts are passed on", async () => {
  const { fontFile } = await load();
  expect(await fontFile("playfairdisplay/v40/a-B_c.0.woff2")).not.toBeNull();
  for (const path of [
    "",
    "../x/v1/a.woff2",
    "a/v1/../../b.woff2",
    "a/v1/b.ttf",
    "a/v1/b.woff2?x",
    "http://a.example/v1/b.woff2",
  ])
    expect(await fontFile(path)).toBeNull();
  expect(asked).toEqual(["https://fonts.gstatic.com/s/playfairdisplay/v40/a-B_c.0.woff2"]);
});
