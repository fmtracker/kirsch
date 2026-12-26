import { redirect } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { playlistFields } from "#lib/server/playlists.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals }) => {
  const key = url.searchParams.get("invite");
  const playlist = await locals.femme.getPlaylist(params.id, key ?? undefined);
  return {
    playlist,
    /** An invitation the visitor has not taken yet. */
    invited: playlist.your_role === null ? key : null,
    now: Math.floor(Date.now() / 1000),
  };
};

export const actions: Actions = {
  update: async (event) => {
    await requireUser(event);
    const fields = playlistFields(await event.request.formData());
    return attempt(
      async () => {
        await event.locals.femme.updatePlaylist(event.params.id, fields);
        return { of: "update" };
      },
      { of: "update" },
    );
  },
  invite: async (event) => {
    await requireUser(event);
    return attempt(async () => {
      await event.locals.femme.inviteToPlaylist(event.params.id);
      return { of: "invite" };
    });
  },
  close: async (event) => {
    await requireUser(event);
    return attempt(async () => {
      await event.locals.femme.closeInvitation(event.params.id);
      return { of: "invite" };
    });
  },
  join: async (event) => {
    await requireUser(event);
    const key = field(await event.request.formData(), "invite");
    const problem = await attempt(async () => {
      await event.locals.femme.joinPlaylist(event.params.id, key);
      return null;
    });
    if (problem) return problem;
    // Without the key, which must not stay in what the visitor may copy.
    redirect(303, `/playlist/${event.params.id}`);
  },
  delete: async (event) => {
    const user = await requireUser(event);
    const problem = await attempt(async () => {
      await event.locals.femme.deletePlaylist(event.params.id);
      return null;
    });
    if (problem) return problem;
    redirect(303, `/user/${user.username}/playlists`);
  },
};
