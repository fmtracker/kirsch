import { listQuery, requireAdmin } from "#lib/server/admin.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "moderator");
  return {
    apps: await event.locals.femme.adminApps(listQuery(event.url)),
    now: Math.floor(Date.now() / 1000),
  };
};

export const actions: Actions = {
  remove: async (event) => {
    await requireAdmin(event, "moderator");
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(
      async () => {
        await event.locals.femme.adminDeleteApp(id);
        return { of: "remove", done: "The app is removed" };
      },
      { of: "remove" },
    );
  },
};
