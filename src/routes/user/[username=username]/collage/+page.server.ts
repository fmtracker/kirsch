import { parsePeriod, rangeOf } from "#lib/period.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const period = parsePeriod(url.searchParams.get("period"), "30d");
  const { items } = await locals.femme.top(params.username, "albums", {
    ...rangeOf(period, Math.floor(Date.now() / 1000)),
    tz: locals.timeZone,
    limit: 9,
  });
  return { period, albums: items };
};
