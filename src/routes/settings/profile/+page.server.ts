import { fail } from "@sveltejs/kit";
import * as v from "valibot";
import { countryOptions } from "#lib/countries.ts";
import { rangeOf } from "#lib/period.ts";
import { coverOf } from "#lib/picture.ts";
import { usernameRule } from "#lib/server/account.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { femme } = event.locals;
  const now = Math.floor(Date.now() / 1000);
  const [{ about, theme, now_playing, last_played }, week] = await Promise.all([
    femme.getProfile(user.username),
    // As on the profile, and only for whom it takes its colour from them.
    user.accent === "week"
      ? femme.top(user.username, "albums", { ...rangeOf("7d", now), limit: 3 }).then(
          ({ items }) => items.map(({ id }) => `/art/albums/${id}?size=small`),
          () => [],
        )
      : [],
  ]);
  const play = now_playing ?? last_played;
  return {
    about: about ?? "",
    look: { theme, covers: { cover: play ? [coverOf(play)] : [], week } },
    countries: countryOptions(),
  };
};

export const actions: Actions = {
  default: async (event) => {
    const user = await requireUser(event);
    const form = await event.request.formData();
    const username = v.safeParse(usernameRule, field(form, "username"));
    if (!username.success) return fail(400, { message: username.issues[0].message });
    const accent = field(form, "accent");
    const bannerColor = field(form, "banner_color");
    return attempt(async () => {
      await event.locals.femme.updateMe({
        display_name: field(form, "display_name"),
        // Sent only when it is new, as changes are counted.
        ...(username.output === user.username ? {} : { username: username.output }),
        accent: accent === "custom" ? field(form, "custom") : accent,
        ...(bannerColor ? { banner_color: bannerColor } : {}),
        // Without a background there is no box to tick, and what was chosen for the last one stays.
        ...(user.background ? { background_blur: form.has("background_blur") } : {}),
        about: field(form, "about"),
        country: field(form, "country"),
      });
    });
  },
};
