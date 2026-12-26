import { fail } from "@sveltejs/kit";
import * as v from "valibot";
import { usernameRule } from "#lib/server/account.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  return { about: (await event.locals.femme.getProfile(user.username)).about ?? "" };
};

export const actions: Actions = {
  names: async (event) => {
    const user = await requireUser(event);
    const form = await event.request.formData();
    const username = v.safeParse(usernameRule, field(form, "username"));
    if (!username.success) return fail(400, { of: "names", message: username.issues[0].message });
    return attempt(
      async () => {
        await event.locals.femme.updateMe({
          display_name: field(form, "display_name"),
          // Sent only when it is new, as changes are counted.
          ...(username.output === user.username ? {} : { username: username.output }),
        });
        return { saved: "names" };
      },
      { of: "names" },
    );
  },

  accent: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const choice = field(form, "accent");
    const bannerColor = field(form, "banner_color");
    return attempt(
      async () => {
        await event.locals.femme.updateMe({
          accent: choice === "custom" ? field(form, "custom") : choice,
          ...(bannerColor ? { banner_color: bannerColor } : {}),
        });
        return { saved: "accent" };
      },
      { of: "accent" },
    );
  },

  about: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    return attempt(
      async () => {
        await event.locals.femme.updateMe({ about: field(form, "about") });
        return { saved: "about" };
      },
      { of: "about" },
    );
  },
};
