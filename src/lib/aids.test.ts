import { expect, test } from "vite-plus/test";
import { readAids } from "./aids.svelte.ts";

test("only known aids are read, as the cookie ends up in the HTML", () => {
  expect(readAids("links motion")).toEqual(["motion", "links"]);
  expect(readAids('motion" onload="alert(1) contrast')).toEqual(["contrast"]);
  expect(readAids("")).toEqual([]);
  expect(readAids(undefined)).toEqual([]);
});
