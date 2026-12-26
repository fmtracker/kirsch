import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ params, locals }) => {
  const [profile, user] = await Promise.all([
    locals.femme.getProfile(params.username),
    locals.getUser(),
  ]);
  const own = user?.username.toLowerCase() === profile.username.toLowerCase();
  // Shared taste is missing for private profiles and too short histories; neither is an error.
  const similarity =
    user && !own ? await locals.femme.similarity(profile.username).catch(() => null) : null;
  return {
    profile,
    own,
    sharedTaste: similarity?.shared_taste ?? null,
    now: Math.floor(Date.now() / 1000),
  };
};
