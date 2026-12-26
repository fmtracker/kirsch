import { expect, test } from "vite-plus/test";
import { compactCount, count, plural } from "#lib/format.ts";
import { readerLocale, withLocale } from "./locale.ts";

test("the reader's locale is the first one the browser asks for", () => {
  expect(readerLocale("de-DE,de;q=0.9,en;q=0.8")).toBe("de-DE");
  expect(readerLocale("de-x-made-up")).toBe("de");
  expect([null, "", "*", "not a tag", "zz"].map(readerLocale)).toEqual(Array(5).fill("en"));
});

test("numbers follow the locale of their own request", async () => {
  const late = (locale: string) =>
    withLocale(locale, async () => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      return [count(47490), plural(1200, "play"), compactCount(11921)];
    });
  expect(await Promise.all([late("de"), late("en"), late("en-IN")])).toEqual([
    ["47.490", "1.200 plays", "11,9K"],
    ["47,490", "1,200 plays", "11.9K"],
    ["47,490", "1,200 plays", "11.9K"],
  ]);
  expect(withLocale("en-IN", () => count(1234567))).toBe("12,34,567");
  expect(count(47490)).toBe("47,490");
});
