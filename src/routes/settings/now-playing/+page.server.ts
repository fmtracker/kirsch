import { attempt, field } from "#lib/server/attempt.ts";
import type { NowPlaying } from "#lib/server/femme/schemas.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { femme } = event.locals;
  const [profile, { scrobbles }] = await Promise.all([
    femme.getProfile(user.username),
    femme.history(user.username, { limit: 1 }),
  ]);
  const last = scrobbles[0];
  const sample: NowPlaying | null =
    profile.now_playing ?? (last ? { ...last, started_at: last.listened_at } : null);
  return { sample, accent: profile.accent_color };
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
