import { redirect } from "@sveltejs/kit";
import { attempt } from "#lib/server/attempt.ts";
import { playlistFields } from "#lib/server/playlists.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => ({
  playlists: (await locals.femme.listPlaylists(params.username)).items,
});

export const actions: Actions = {
  create: async (event) => {
    await requireUser(event);
    const fields = playlistFields(await event.request.formData());
    let id = 0;
    const problem = await attempt(async () => {
      ({ id } = await event.locals.femme.createPlaylist(fields));
      return null;
    });
    if (problem) return problem;
    redirect(303, `/playlist/${id}`);
  },
};
