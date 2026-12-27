import { existsSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { countryCodes, countryName, isOnMap } from "./countries.ts";

test("every country to choose has a flag and a name", () => {
  expect(countryCodes.filter((code) => !existsSync(`static/flags/${code}.svg`))).toEqual([]);
  expect(countryCodes.filter((code) => countryName(code) === code)).toEqual([]);
});

test("codes of MusicBrainz that are no country keep their own name", () => {
  expect(countryName("RU")).toBe("Russia");
  expect(countryName("SU")).toBe("Soviet Union");
  expect(countryName("XW")).toBe("Worldwide");
  expect([isOnMap("RU"), isOnMap("SU")]).toEqual([true, false]);
});
