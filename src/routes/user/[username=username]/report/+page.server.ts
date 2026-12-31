import {
  bucketOf,
  fillBuckets,
  lastMonths,
  parsePeriod,
  previousRange,
  rangeOf,
} from "#lib/period.ts";
import { perNumber } from "#lib/server/hours.ts";
import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

const day = 86_400;

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const { femme, timeZone } = locals;
  const name = params.username;
  const now = Math.floor(Date.now() / 1000);
  const period = parsePeriod(url.searchParams.get("period"), "30d");
  const asked = url.searchParams.get("view");
  const view = asked === "artists" || asked === "when" ? asked : "overview";
  const range = { ...rangeOf(period, now), tz: timeZone };
  const summary = femme.summary(name, range);
  const bucket = bucketOf(period);
  const before = previousRange(period, now);
  const activity = async () => {
    const buckets = await femme.activity(name, bucket, range);
    const from = range.from ?? (await summary).first_at ?? now;
    return { bucket, values: fillBuckets(buckets, { from, to: now, timeZone, bucket }) };
  };

  // Counting all of time for the parts as well would hold up what the page waits for.
  if (period === "all") await summary;
  // Each part asks femme only for what it shows. The page does not wait for these. They stream in
  // after it, but are asked for right away.
  const later = {
    overview:
      view === "overview"
        ? {
            previous: before ? settled(femme.summary(name, { ...before, tz: timeZone })) : null,
            // The size travels with its values: on a period change the chart still draws the old ones for
            // a moment, and a day read as a month is no date.
            activity: settled(activity()),
            genres: settled(femme.top(name, "genres", { ...range, limit: 10 })),
            // Every one of them, for the map.
            countries: settled(femme.top(name, "countries", { ...range, limit: 200 })),
            years: settled(femme.top(name, "years", { ...range, limit: 10 })),
          }
        : null,
    artists:
      view === "artists"
        ? {
            months: settled(
              Promise.all(
                lastMonths(12, now, timeZone).map(async ({ month, from, to }) => ({
                  month,
                  items: (await femme.top(name, "artists", { from, to, tz: timeZone, limit: 8 }))
                    .items,
                })),
              ).then((months) => {
                // Nothing to draw before the first month with plays.
                const first = months.findIndex(({ items }) => items.length > 0);
                return first < 0 ? [] : months.slice(first);
              }),
            ),
            // As long as femme allows, to know where the artists shown were outside of the first ten.
            moves: before
              ? settled(
                  Promise.all([
                    femme.top(name, "artists", { ...before, tz: timeZone, limit: 200 }),
                    femme.top(name, "artists", { ...range, limit: 200 }),
                  ]).then(([old, current]) => ({ before: old.items, now: current.items })),
                )
              : null,
          }
        : null,
    when:
      view === "when"
        ? {
            hours: settled(
              femme
                .activity(name, "hour_of_day", range)
                .then((buckets) => perNumber(buckets, 0, 24)),
            ),
            // Monday is 1.
            weekdays: settled(
              femme.activity(name, "weekday", range).then((buckets) => perNumber(buckets, 1, 7)),
            ),
            year: settled(
              femme
                .activity(name, "day", { from: now - 370 * day, tz: timeZone })
                .then((buckets) =>
                  fillBuckets(buckets, { from: now - 370 * day, to: now, timeZone, bucket: "day" }),
                ),
            ),
          }
        : null,
  };
  return { period, view, summary: await summary, ...later };
};
