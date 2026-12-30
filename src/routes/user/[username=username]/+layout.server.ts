import { profileOf } from "#lib/server/profile.ts";
import { renderAbout } from "#lib/server/about.ts";
import { rangeOf } from "#lib/period.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ params, locals }) => {
  const now = Math.floor(Date.now() / 1000);
  const [{ about, ...profile }, user, topArtist, badges, week] = await Promise.all([
    profileOf(locals, params.username),
    locals.getUser(),
    // All time, so the backdrop does not change with the period. It is decoration, so a failure
    // only leaves it out.
    locals.femme.top(params.username, "artists", { limit: 1 }).then(
      (top) => top.items[0]?.id ?? null,
      () => null,
    ),
    // An extra as well.
    locals.femme.badges(params.username).then(
      ({ items }) => items.filter((badge) => badge.shown),
      () => [],
    ),
    profileOf(locals, params.username).then(({ accent_from }) =>
      accent_from === "week"
        ? locals.femme
            .top(params.username, "albums", { ...rangeOf("7d", now), limit: 3 })
            .then((top) => top.items.map((album) => album.id))
            .catch(() => [])
        : [],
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
    badges,
    /** The top albums of the last days, when the profile takes its colours from them. */
    week,
    sharedTaste: similarity?.shared_taste ?? null,
    now,
  };
};
