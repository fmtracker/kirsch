import { shoutActions, shoutsOn } from "#lib/server/shouts.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals }) => {
  const before = Number(url.searchParams.get("before"));
  return {
    shouts: await shoutsOn(locals.femme, params.username, {
      limit: 50,
      before: Number.isSafeInteger(before) && before > 0 ? before : undefined,
    }),
  };
};

export const actions = shoutActions;
