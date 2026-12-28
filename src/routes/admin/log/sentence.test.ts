import { expect, test } from "vite-plus/test";
import { sentence } from "./sentence.ts";

const entry = (action: string, target: string | null, detail: string | null = null) =>
  sentence({ id: 1, at: 1, admin: "ada", action, target, detail });

test("a merge leads to the item that is left, and what is gone has no link", () => {
  expect(entry("artist.merge", "12", "7")).toEqual({
    verb: "merged artist 12 into",
    target: "7",
    href: "/admin/music/artists/7",
    detail: null,
  });
  expect(entry("user.delete", "grace").href).toBeNull();
  expect(entry("user.suspend", "grace", "spam")).toMatchObject({
    href: "/admin/users/grace",
    detail: "spam",
  });
});

test("a setting has its name, and an unknown action still shows", () => {
  expect(entry("setting.change", "sign_ups", "false").target).toBe("Sign-ups");
  expect(entry("genre.edit", "3")).toMatchObject({ verb: "genre.edit", target: "3", href: null });
});
