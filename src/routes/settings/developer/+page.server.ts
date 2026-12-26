import { fail } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireUser(event);
  return event.locals.femme.listApps();
};

export const actions: Actions = {
  create: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const name = field(form, "name");
    const redirects = field(form, "redirect_uris");
    const redirect_uris = redirects.split(/\s+/).filter(Boolean);
    const values = { name, redirects };
    if (!name) return fail(400, { ...values, message: "Name the app" });
    if (redirect_uris.length > 5)
      return fail(400, { ...values, message: "At most 5 redirect addresses" });
    return attempt(async () => {
      await event.locals.femme.createApp({ name, redirect_uris });
      return { created: true };
    }, values);
  },
  delete: async (event) => {
    await requireUser(event);
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(async () => {
      await event.locals.femme.deleteApp(id);
      return { deleted: true };
    });
  },
};
