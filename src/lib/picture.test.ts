import { expect, test } from "vite-plus/test";
import { cropAround, isAnimated } from "./picture.ts";

test("a crop has the shape of its kind and stays in the image", () => {
  const wide = { width: 900, height: 300 };
  const middle = { x: 450, y: 150 };
  expect(cropAround(wide, "avatar", 1, middle)).toEqual({ x: 300, y: 0, width: 300, height: 300 });
  expect(cropAround(wide, "banner", 1, middle)).toEqual({ x: 0, y: 37.5, width: 900, height: 225 });
  expect(cropAround(wide, "avatar", 2, { x: 5000, y: -10 })).toEqual({
    x: 750,
    y: 0,
    width: 150,
    height: 150,
  });
});

test("an image that moves is told from one that does not", () => {
  const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
  const frame = "\x21\xf9\x04\x00\x0a\x00\x00\x00\x2c";
  expect(isAnimated(bytes(`GIF89a${frame}..${frame}`))).toBe(true);
  expect(isAnimated(bytes(`GIF89a${frame}..`))).toBe(false);
  expect(isAnimated(bytes("\x89PNG\r\n\x1a\n....IHDR..acTL..IDAT"))).toBe(true);
  // Only what stands before the picture counts.
  expect(isAnimated(bytes("\x89PNG\r\n\x1a\n....IHDR..IDAT..acTL"))).toBe(false);
  expect(isAnimated(bytes("RIFF....WEBPVP8X....\x02..."))).toBe(true);
  expect(isAnimated(bytes("RIFF....WEBPVP8X....\x10..."))).toBe(false);
  expect(isAnimated(bytes("RIFF....WEBPVP8 ....\x02..."))).toBe(false);
  expect(isAnimated(bytes("\xff\xd8\xff"))).toBe(false);
  expect(isAnimated(bytes(""))).toBe(false);
});
