import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const [track, listeners, user] = await Promise.all([
    locals.femme.getTrack(params.id),
    locals.femme.listeners("tracks", params.id, 10),
    locals.getUser(),
  ]);
  const last = track.you?.last_at;
  // A track has no album or cover of its own; the visitor's last play of it may name both.
  const recent =
    user && last ? await locals.femme.history(user.username, { from: last, to: last + 1 }) : null;
  const play = recent?.scrobbles.find((entry) => entry.track.id === track.id);
  return {
    track,
    listeners: listeners.items,
    activity: settled(locals.femme.itemActivity("tracks", track.id)),
    album: play?.album ?? null,
    cover: play?.cover ?? null,
    signedIn: user !== null,
  };
};
