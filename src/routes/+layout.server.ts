import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals, depends }) => {
  depends("app:tz", "app:plays");
  // The frame of an error page must not fail with femme.
  const user = await locals.getUser().catch(() => null);
  // The profile would count every play, on every page, to tell whether there is one.
  const latest = user
    ? await locals.femme.history(user.username, { limit: 1 }).catch(() => null)
    : null;
  return {
    site: await locals.getSite(),
    username: user?.username ?? null,
    me: user && {
      username: user.username,
      display_name: user.display_name,
      avatar: user.avatar,
      is_admin: user.is_admin,
    },
    hasNoPlays: latest?.scrobbles.length === 0,
    timeZone: locals.timeZone,
  };
};
