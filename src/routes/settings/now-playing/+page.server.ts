import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const profile = await event.locals.femme.getProfile(user.username);
  return { sample: profile.now_playing ?? profile.last_played, accent: profile.accent_color };
};

export const actions: Actions = {
  default: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const color = field(form, "color");
    return attempt(async () => {
      await event.locals.femme.updateMe({
        widget: {
          color: color === "custom" ? field(form, "custom") : color,
          visualizer: field(form, "visualizer"),
          background: field(form, "background"),
          cover: form.has("cover"),
          client: form.has("client"),
          visibility: field(form, "visibility"),
        },
      });
    });
  },
};
