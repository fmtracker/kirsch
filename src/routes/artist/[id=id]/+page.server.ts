import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const artist = await locals.femme.getArtist(params.id);
  // Another name of an artist leads to the one that is kept.
  if (artist.id !== params.id) redirect(301, `/artist/${artist.id}`);
  const [genre] = artist.genres;
  const [tracks, albums, listeners, similar] = await Promise.all([
    locals.femme.artistTop(artist.id, "tracks", 10),
    locals.femme.artistTop(artist.id, "albums", 12),
    locals.femme.listeners("artists", artist.id, 10),
    genre ? locals.femme.getGenre(genre.id) : null,
  ]);
  return {
    artist,
    tracks: tracks.items,
    albums: albums.items,
    listeners: listeners.items,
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
