import { spansSince } from "#lib/wrapped.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals, depends }) => {
  depends("app:tz");
  const { first_at } = await locals.femme.summary(params.username, {});
  const now = Math.floor(Date.now() / 1000);
  return { years: first_at === null ? [] : spansSince(first_at, now, locals.timeZone) };
};
