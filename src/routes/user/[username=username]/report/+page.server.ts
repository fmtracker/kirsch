import { bucketOf, fillBuckets, parsePeriod, previousRange, rangeOf } from "#lib/period.ts";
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
  const range = { ...rangeOf(period, now), tz: timeZone };
  const summary = await femme.summary(name, range);
  const bucket = bucketOf(period);
  const before = previousRange(period, now);
  const from = range.from ?? summary.first_at ?? now;

  return {
    period,
    summary,
    previous: before ? settled(femme.summary(name, { ...before, tz: timeZone })) : null,
    // The size travels with its values: on a period change the chart still draws the old ones for
    // a moment, and a day read as a month is no date.
    activity: settled(
      femme.activity(name, bucket, range).then((buckets) => ({
        bucket,
        values: fillBuckets(buckets, { from, to: now, timeZone, bucket }),
      })),
    ),
    hours: settled(
      femme.activity(name, "hour_of_day", range).then((buckets) => perNumber(buckets, 0, 24)),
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
    genres: settled(femme.top(name, "genres", { ...range, limit: 10 })),
    countries: settled(femme.top(name, "countries", { ...range, limit: 10 })),
    years: settled(femme.top(name, "years", { ...range, limit: 10 })),
  };
};
