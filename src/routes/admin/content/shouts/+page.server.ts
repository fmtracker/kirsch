import { listQuery, requireAdmin } from "#lib/server/admin.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "moderator");
  return {
    shouts: await event.locals.femme.adminShouts(listQuery(event.url)),
    now: Math.floor(Date.now() / 1000),
  };
};

export const actions: Actions = {
  remove: async (event) => {
    await requireAdmin(event, "moderator");
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(
      async () => {
        await event.locals.femme.adminDeleteShout(id);
        return { of: "remove", done: "The shout is removed" };
      },
      { of: "remove" },
    );
  },
};
