import { redirect } from "@sveltejs/kit";
import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const artist = await locals.femme.getArtist(params.id);
  // Another name of an artist leads to the one that is kept.
  if (artist.id !== params.id) redirect(301, `/artist/${artist.id}`);
  const [genre] = artist.genres;
  const user = artist.you?.plays ? await locals.getUser() : null;
  const [tracks, albums, listeners, similar, yours] = await Promise.all([
    locals.femme.artistTop(artist.id, "tracks", 10),
    locals.femme.artistTop(artist.id, "albums", 12),
    locals.femme.listeners("artists", artist.id, 10),
    genre ? locals.femme.getGenre(genre.id) : null,
    user && locals.femme.top(user.username, "tracks", { artist: artist.id, limit: 10 }),
  ]);
  return {
    artist,
    tracks: tracks.items,
    yours: user && yours ? { username: user.username, tracks: yours.items } : null,
    albums: albums.items,
    listeners: listeners.items,
    activity: settled(locals.femme.itemActivity("artists", artist.id)),
    more: genre
      ? {
          genre,
          artists: (similar?.top_artists ?? [])
            .filter((other) => other.id !== artist.id)
            .slice(0, 6),
        }
      : null,
  };
};
