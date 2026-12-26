import { expect, test } from "vite-plus/test";
import { safeNext } from "./session.ts";

test("only paths on this site are followed", () => {
  for (const away of [
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "/.//evil.com",
    "evil",
    "",
    null,
  ]) {
    expect(safeNext(away), String(away)).toBe("/home");
  }
  expect(safeNext("/user/ada?period=7d")).toBe("/user/ada?period=7d");
});
