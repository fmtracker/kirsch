import { type BlockType, isTimed, layoutOf } from "#lib/blocks.ts";
import { fillBuckets, parsePeriod, rangeOf } from "#lib/period.ts";
import { emblemOf } from "#lib/server/emblem.ts";
import { perNumber } from "#lib/server/hours.ts";
import { profileOf } from "#lib/server/profile.ts";
import { shoutActions, shoutsOn } from "#lib/server/shouts.ts";
import { settled } from "#lib/server/settled.ts";
import { trend } from "#lib/server/trend.ts";
import type { PageServerLoad } from "./$types";

const day = 86_400;

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const { femme, timeZone } = locals;
  const name = params.username;
  const profile = await profileOf(locals, name);
  const layout = layoutOf(profile.layout, profile.about !== null);
  // Each block asks femme only when it is on the page.
  const has = (type: BlockType) => layout.some((block) => block.type === type);
  const period = parsePeriod(url.searchParams.get("period"), "30d");
  const now = Math.floor(Date.now() / 1000);
  const range = { ...rangeOf(period, now), tz: timeZone };
  const top = (kind: "artists" | "albums" | "tracks" | "genres" | "countries", limit: number) =>
    has(kind) ? settled(femme.top(name, kind, { ...range, limit })) : null;

  const user = await locals.getUser();
  // femme compares nobody with who is private.
  const visits =
    user && !user.is_private && user.username.toLowerCase() !== profile.username.toLowerCase();

  const first = Promise.all([
    layout.some(({ type }) => isTimed(type)) ? femme.summary(name, range) : null,
    has("plays") ? femme.history(name, { limit: 10 }) : null,
    has("song") || has("shelf") ? femme.pins(name) : null,
    has("loved") ? femme.listLoves(name, "tracks", { limit: 10 }) : null,
    has("playlists") ? femme.listPlaylists(name) : null,
    // An extra, and there is none when either of the two is private.
    visits ? femme.shared(name).catch(() => null) : null,
    has("eras") ? femme.eras(name, timeZone) : null,
    has("emblem") ? emblemOf(femme, name, now) : null,
  ]);
  const from = now - 370 * day;
  // Counting all of time for these as well would hold up what the page waits for.
  if (period === "all") await first;
  // The page does not wait for these. They stream in after it, but are asked for right away.
  const later = {
    trend: has("stats")
      ? settled(
          trend(femme, name, { period, now, timeZone, firstAt: profile.first_play_at ?? null }),
        )
      : null,
    shouts: has("shouts") ? settled(shoutsOn(femme, name, { limit: 5 })) : null,
    artists: top("artists", 9),
    albums: top("albums", 9),
    tracks: top("tracks", 10),
    genres: top("genres", 10),
    // Every one of them, for the map.
    countries: top("countries", 200),
    hours: has("clock")
      ? settled(
          femme.activity(name, "hour_of_day", range).then((buckets) => perNumber(buckets, 0, 24)),
        )
      : null,
    // Monday is 1.
    weekdays: has("weekdays")
      ? settled(femme.activity(name, "weekday", range).then((buckets) => perNumber(buckets, 1, 7)))
      : null,
    year: has("year")
      ? settled(
          femme
            .activity(name, "day", { from, tz: timeZone })
            .then((buckets) => fillBuckets(buckets, { from, to: now, timeZone, bucket: "day" })),
        )
      : null,
  };
  const [summary, recent, pins, loved, playlists, shared, eras, emblem] = await first;
  return {
    layout,
    shared: shared && (shared.total > 0 || shared.suggestion) ? shared : null,
    period,
    summary,
    recent: recent?.scrobbles ?? [],
    pins,
    eras: eras?.items ?? [],
    emblem: emblem?.square ?? null,
    loved: loved?.items ?? [],
    playlists: playlists?.items ?? [],
    ...later,
  };
};

export const actions = shoutActions;
