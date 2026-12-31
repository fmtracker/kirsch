import { profileOf } from "#lib/server/profile.ts";
import { spansSince } from "#lib/wrapped.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals, depends }) => {
  depends("app:tz");
  const { first_play_at } = await profileOf(locals, params.username);
  const now = Math.floor(Date.now() / 1000);
  return {
    years: first_play_at === undefined ? [] : spansSince(first_play_at, now, locals.timeZone),
  };
};
