import { fail } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { findFont } from "#lib/server/fonts.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { username, theme, accent_color, now_playing, last_played } =
    await event.locals.femme.getProfile(user.username);
  return {
    username,
    theme,
    accent: accent_color,
    /** What the card shows, which it follows. */
    play: (now_playing ?? last_played)?.started_at ?? 0,
    isPrivate: user.is_private,
  };
};

export const actions: Actions = {
  save: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    let font: string | null = field(form, "font");
    if (font === "google") {
      const name = field(form, "google");
      try {
        font = await findFont(name);
      } catch {
        return fail(502, { message: "Google Fonts does not answer, try again later" });
      }
      if (!font) return fail(400, { message: `Google Fonts has no font for text called ${name}` });
    }
    return attempt(async () => {
      await event.locals.femme.updateMe({
        theme: {
          font,
          corners: field(form, "corners"),
          texture: field(form, "texture"),
          cards: field(form, "cards"),
        },
      });
    });
  },
  copy: async (event) => {
    await requireUser(event);
    const from = field(await event.request.formData(), "from");
    return attempt(async () => {
      await event.locals.femme.copyTheme(from);
      return { done: `Your profile has the theme of ${from} now` };
    });
  },
};
