import { sameDays } from "#lib/period.ts";
import type { Femme } from "./femme/client.ts";

/** What was played on today's date in earlier years, the latest first. */
export async function onThisDay(femme: Femme, username: string, now: number, tz: string) {
  const { first_at } = await femme.summary(username);
  if (first_at === null) return [];
  const days = await Promise.all(
    sameDays(now, first_at, tz).map(async ({ years, date, from, to }) => {
      const range = { from, to, tz };
      const [{ plays }, artists, tracks] = await Promise.all([
        femme.summary(username, range),
        femme.top(username, "artists", { ...range, limit: 1 }),
        femme.top(username, "tracks", { ...range, limit: 1 }),
      ]);
      return { years, date, plays, artist: artists.items[0], track: tracks.items[0] };
    }),
  );
  return days.filter((day) => day.plays > 0);
}
