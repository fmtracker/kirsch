import { emblem } from "#lib/emblem.ts";
import { perNumber } from "./hours.ts";

const day = 86_400;

/**
 * What an emblem is drawn from: the last half year, so that it changes slowly. By UTC and whole
 * days, so that everyone sees the same one.
 */
export async function emblemOf(femme: App.Locals["femme"], username: string, now: number) {
  const range = { from: now - (now % day) - 180 * day, tz: "UTC" };
  const [genres, buckets] = await Promise.all([
    femme.top(username, "genres", { ...range, limit: 6 }),
    femme.activity(username, "hour_of_day", range),
  ]);
  const hours = perNumber(buckets, 0, 24);
  return {
    square: emblem(genres.items, hours),
    wide: emblem(genres.items, hours, "wide"),
  };
}
