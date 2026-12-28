import { expect, test } from "vite-plus/test";
import { changedFields } from "./admin.ts";

test("only what someone changed is sent, and an emptied field and a cleared box count", () => {
  const form = new FormData();
  for (const [name, value] of [
    ["was:name", "Burial"],
    ["name", " Burial "],
    ["was:text", "one\ntwo"],
    ["text", "one\r\ntwo"],
    ["was:country", "GB"],
    ["country", ""],
    ["was:shouts", "on"],
    ["was:title", "Untrue"],
    ["title", "Untrue 2"],
    ["unasked", "x"],
  ] as const) {
    form.append(name, value);
  }
  expect(changedFields(form)).toEqual({ country: "", shouts: "", title: "Untrue 2" });
});
