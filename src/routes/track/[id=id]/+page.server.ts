import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const track = await locals.femme.getTrack(params.id);
  const user = await locals.getUser();
  const last = track.you?.last_at;
  // A track has no album or cover of its own; the visitor's last play of it may name both.
  const [listeners, recent] = await Promise.all([
    locals.femme.listeners("tracks", track.id, 10),
    user && last ? locals.femme.history(user.username, { from: last, to: last + 1 }) : null,
  ]);
  const play = recent?.scrobbles.find((entry) => entry.track.id === track.id);
  return {
    track,
    listeners: listeners.items,
    album: play?.album ?? null,
    cover: play?.cover ?? null,
    signedIn: user !== null,
  };
};
