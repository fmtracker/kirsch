import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals, depends }) => {
  depends("app:tz", "app:plays");
  // The frame of an error page must not fail with femme.
  const user = await locals.getUser().catch(() => null);
  const profile = user ? await locals.femme.getProfile(user.username).catch(() => null) : null;
  return {
    site: await locals.getSite(),
    username: user?.username ?? null,
    me: user && {
      username: user.username,
      display_name: user.display_name,
      avatar: user.avatar,
      is_admin: user.is_admin,
    },
    hasNoPlays: profile?.plays === 0,
    timeZone: locals.timeZone,
  };
};
