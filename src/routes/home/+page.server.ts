import { previousRange, rangeOf } from "#lib/period.ts";
import { onThisDay } from "#lib/server/on-this-day.ts";
import { requireUser } from "#lib/server/session.ts";
import { settled } from "#lib/server/settled.ts";
import { trend } from "#lib/server/trend.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  event.depends("app:tz");
  const { femme, timeZone: tz } = event.locals;
  const name = user.username;
  const now = Math.floor(Date.now() / 1000);
  const profile = await femme.getProfile(name);
  if (profile.plays === 0) return { name, now, week: null };

  const week = { ...rangeOf("7d", now), tz };
  const [summary, recent] = await Promise.all([
    femme.summary(name, week),
    femme.history(name, { limit: 10 }),
  ]);
  return {
    name,
    now,
    week: {
      nowPlaying: profile.now_playing,
      summary,
      recent: recent.scrobbles,
      previous: settled(femme.summary(name, { ...previousRange("7d", now)!, tz })),
      trend: settled(
        trend(femme, name, { period: "7d", now, timeZone: tz, firstAt: summary.first_at }),
      ),
      onThisDay: settled(onThisDay(femme, name, now, tz)),
      following: settled(femme.followingActivity(9)),
      artists: settled(femme.top(name, "artists", { ...week, limit: 9 })),
      recommended: settled(femme.recommendations("artists", 6)),
      people: settled(femme.neighbours()),
    },
  };
};
