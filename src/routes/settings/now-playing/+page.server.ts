import { coverOf } from "#lib/picture.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import { weekCovers } from "#lib/server/week-covers.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { femme } = event.locals;
  const { now_playing, last_played, accent_color, accent_from, theme } = await femme.getProfile(
    user.username,
  );
  const sample = now_playing ?? last_played;
  let covers: string[] = [];
  if (accent_from === "week") covers = await weekCovers(femme, user.username);
  else if (accent_from === "cover" && sample) covers = [coverOf(sample)];
  return { sample, accent: accent_color, covers, theme };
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
