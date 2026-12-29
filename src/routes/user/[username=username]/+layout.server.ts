import { profileOf } from "#lib/server/profile.ts";
import { renderAbout } from "#lib/server/about.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ params, locals }) => {
  const [{ about, ...profile }, user, topArtist] = await Promise.all([
    profileOf(locals, params.username),
    locals.getUser(),
    // All time, so the backdrop does not change with the period. It is decoration, so a failure
    // only leaves it out.
    locals.femme.top(params.username, "artists", { limit: 1 }).then(
      (top) => top.items[0]?.id ?? null,
      () => null,
    ),
  ]);
  const own = user?.username.toLowerCase() === profile.username.toLowerCase();
  // Shared taste is missing for private profiles and too short histories; neither is an error.
  const similarity =
    user && !own ? await locals.femme.similarity(profile.username).catch(() => null) : null;
  return {
    profile,
    /** Safe HTML. */
    about: about === null ? null : renderAbout(about),
    own,
    topArtist,
    sharedTaste: similarity?.shared_taste ?? null,
    now: Math.floor(Date.now() / 1000),
  };
};
