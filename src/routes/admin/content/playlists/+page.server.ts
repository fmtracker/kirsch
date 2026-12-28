import { changedFields, listQuery, requireAdmin } from "#lib/server/admin.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "moderator");
  return {
    playlists: await event.locals.femme.adminPlaylists(listQuery(event.url)),
    now: Math.floor(Date.now() / 1000),
  };
};

export const actions: Actions = {
  edit: async (event) => {
    await requireAdmin(event, "moderator");
    const form = await event.request.formData();
    const id = field(form, "id");
    return attempt(
      async () => {
        await event.locals.femme.adminEditPlaylist(Number(id), changedFields(form));
        return { of: id, done: "Saved" };
      },
      { of: id },
    );
  },
  remove: async (event) => {
    await requireAdmin(event, "moderator");
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(
      async () => {
        await event.locals.femme.adminDeletePlaylist(id);
        return { of: "remove", done: "The playlist is removed" };
      },
      { of: "remove" },
    );
  },
};
