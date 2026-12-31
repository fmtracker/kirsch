import { profileOf } from "#lib/server/profile.ts";
import { renderAbout } from "#lib/server/about.ts";
import { rangeOf } from "#lib/period.ts";
import type { User } from "#lib/server/femme/schemas.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ params, locals }) => {
  const now = Math.floor(Date.now() / 1000);
  const isOwn = (user: User) => user.username.toLowerCase() === params.username.toLowerCase();
  // All time, so the backdrop does not change with the period. It is decoration, so a failure
  // only leaves it out.
  const topArtist = locals.femme.top(params.username, "artists", { limit: 1 }).then(
    (top) => top.items[0]?.id ?? null,
    () => null,
  );
  const [{ about, ...profile }, user, backdrop, badges, week, similarity] = await Promise.all([
    profileOf(locals, params.username),
    locals.getUser(),
    // A banner or a background stands there instead, and need not wait for it.
    profileOf(locals, params.username).then(({ banner, background }) =>
      banner || background ? null : topArtist,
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
    // Shared taste is missing for private profiles and too short histories; neither is an error.
    locals
      .getUser()
      .then((user) =>
        user && !user.is_private && !isOwn(user)
          ? locals.femme.similarity(params.username).catch(() => null)
          : null,
      ),
  ]);
  return {
    profile,
    /** Safe HTML. */
    about: about === null ? null : renderAbout(about),
    own: user !== null && isOwn(user),
    topArtist: backdrop,
    badges,
    /** The top albums of the last days, when the profile takes its colours from them. */
    week,
    sharedTaste: similarity?.shared_taste ?? null,
    now,
  };
};
