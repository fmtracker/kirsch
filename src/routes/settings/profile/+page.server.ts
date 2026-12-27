import { fail } from "@sveltejs/kit";
import * as v from "valibot";
import { countryCodes, countryName } from "#lib/countries.ts";
import { usernameRule } from "#lib/server/account.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  return {
    about: (await event.locals.femme.getProfile(user.username)).about ?? "",
    // Named and sorted here, as a browser may know a country by another name.
    countries: countryCodes
      .map((value) => ({ value, name: countryName(value) }))
      .toSorted((a, b) => a.name.localeCompare(b.name, "en")),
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
        about: field(form, "about"),
        country: field(form, "country"),
      });
    });
  },
};
