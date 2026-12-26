import { bucketOf, fillBuckets, type Period, rangeOf } from "#lib/period.ts";
import type { Femme } from "./femme/client.ts";

/** Plays of each day, week or month of a period, oldest first. The last one is still running. */
export async function trend(
  femme: Femme,
  username: string,
  span: { period: Period; now: number; timeZone: string; firstAt: number | null },
) {
  const { period, now, timeZone } = span;
  const range = rangeOf(period, now);
  const bucket = bucketOf(period);
  const buckets = await femme.activity(username, bucket, { ...range, tz: timeZone });
  const from = range.from ?? span.firstAt ?? now;
  const plays = fillBuckets(buckets, { from, to: now, timeZone, bucket }).map((b) => b.plays);
  // A period starts in the middle of its first bucket, which would look like a low.
  return { bucket, plays: range.from === undefined ? plays : plays.slice(1) };
}
