import { parsePeriod, rangeOf } from "#lib/period.ts";
import { perNumber } from "#lib/server/hours.ts";
import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const period = parsePeriod(url.searchParams.get("period"), "30d");
  const range = { ...rangeOf(period, Math.floor(Date.now() / 1000)), tz: locals.timeZone };
  const [summary, recent] = await Promise.all([
    locals.femme.summary(params.username, range),
    locals.femme.history(params.username, { limit: 10 }),
  ]);
  return {
    period,
    summary,
    recent: recent.scrobbles,
    artists: settled(locals.femme.top(params.username, "artists", { ...range, limit: 9 })),
    albums: settled(locals.femme.top(params.username, "albums", { ...range, limit: 9 })),
    tracks: settled(locals.femme.top(params.username, "tracks", { ...range, limit: 10 })),
    hours: settled(
      locals.femme
        .activity(params.username, "hour_of_day", range)
        .then((buckets) => perNumber(buckets, 0, 24)),
    ),
  };
};
