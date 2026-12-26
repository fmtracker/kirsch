import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireUser(event);
  event.depends("app:imports");
  return event.locals.femme.listImports();
};

export const actions: Actions = {
  stop: async (event) => {
    await requireUser(event);
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(async () => {
      await event.locals.femme.stopImport(id);
      return { stopped: true };
    });
  },
};
