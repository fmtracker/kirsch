import { expect, test } from "vite-plus/test";
import { countryName, isOnMap } from "./countries.ts";

test("codes of MusicBrainz that are no country keep their own name", () => {
  expect(countryName("RU")).toBe("Russia");
  expect(countryName("SU")).toBe("Soviet Union");
  expect(countryName("XW")).toBe("Worldwide");
  expect([isOnMap("RU"), isOnMap("SU")]).toEqual([true, false]);
});
