import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const album = await locals.femme.getAlbum(params.id);
  const [tracks, listeners] = await Promise.all([
    locals.femme.albumTracks(album.id),
    locals.femme.listeners("albums", album.id, 10),
  ]);
  return { album, tracks: tracks.items, listeners: listeners.items };
};
