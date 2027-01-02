import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const [album, tracks, listeners] = await Promise.all([
    locals.femme.getAlbum(params.id),
    locals.femme.albumTracks(params.id),
    locals.femme.listeners("albums", params.id, 10),
  ]);
  return {
    album,
    tracks: tracks.items,
    listeners: listeners.items,
    activity: settled(locals.femme.itemActivity("albums", album.id)),
  };
};
