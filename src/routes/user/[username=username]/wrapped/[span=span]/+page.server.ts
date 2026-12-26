import { error } from "@sveltejs/kit";
import { perNumber } from "#lib/server/hours.ts";
import { parseSpan, slidesOf, spanRange } from "#lib/wrapped.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals, depends }) => {
  depends("app:tz");
  const { femme, timeZone } = locals;
  const name = params.username;
  // The route only matches what parses.
  const span = parseSpan(params.span)!;
  const now = Math.floor(Date.now() / 1000);
  const bounds = spanRange(span, timeZone);
  if (bounds.from > now) error(404, "That time has not come yet");
  const range = { ...bounds, tz: timeZone };
  const [summary, artists, tracks, albums, genres, hours, buckets] = await Promise.all([
    femme.summary(name, range),
    femme.top(name, "artists", { ...range, limit: 5 }),
    femme.top(name, "tracks", { ...range, limit: 5 }),
    femme.top(name, "albums", { ...range, limit: 1 }),
    femme.top(name, "genres", { ...range, limit: 5 }),
    femme.activity(name, "hour_of_day", range),
    femme.activity(name, span.month === null ? "month" : "day", range),
  ]);
  return {
    span,
    running: bounds.to > now,
    slides: slidesOf({
      plays: summary.plays,
      artists: summary.artists,
      albums: summary.albums,
      tracks: summary.tracks,
      longestStreak: summary.longest_streak_days,
      topArtists: artists.items,
      topTracks: tracks.items,
      topAlbums: albums.items,
      genres: genres.items,
      hours: perNumber(hours, 0, 24),
      buckets: buckets.map((entry) => ({ bucket: String(entry.bucket), plays: entry.plays })),
    }),
  };
};
