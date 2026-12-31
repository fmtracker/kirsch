import { attempt } from "#lib/server/attempt.ts";
import { emblemOf } from "#lib/server/emblem.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { femme } = event.locals;
  const { username, avatar, banner } = user;
  const [emblem, badges] = await Promise.all([
    emblemOf(femme, username, Math.floor(Date.now() / 1000)),
    femme.badges(username),
  ]);
  return { username, emblem, badges: badges.items, avatar, banner };
};

export const actions: Actions = {
  default: async (event) => {
    await requireUser(event);
    const shown = (await event.request.formData()).getAll("shown").map(String);
    return attempt(async () => {
      await event.locals.femme.showBadges(shown);
      return { done: "Your badges are saved" };
    });
  },
};
