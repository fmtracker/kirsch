import { defineParams } from "@sveltejs/kit/params";
import { fontName } from "./lib/theme.ts";
import { parseSpan } from "./lib/wrapped.ts";

const oneOf =
  <const Value extends string>(...values: Value[]) =>
  (param: string) =>
    values.find((value) => value === param);

export const params = defineParams({
  font: (param) => (fontName.test(param) ? param : undefined),
  id: (param) => (/^[1-9]\d{0,15}$/.test(param) ? Number(param) : undefined),
  username: (param) => (/^[A-Za-z0-9_-]{2,32}$/.test(param) ? param : undefined),
  item: oneOf("artists", "albums", "tracks"),
  top: oneOf("artists", "albums", "tracks", "genres", "countries", "years"),
  art: oneOf("albums", "artists", "tracks"),
  own: oneOf("covers", "profiles"),
  follows: oneOf("followers", "following"),
  picture: oneOf("avatar", "banner", "background"),
  span: (param) => (parseSpan(param) ? param : undefined),
});
