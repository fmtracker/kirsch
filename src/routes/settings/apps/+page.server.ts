import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireUser(event);
  return event.locals.femme.listAuthorizations();
};

export const actions: Actions = {
  revoke: async (event) => {
    await requireUser(event);
    const id = field(await event.request.formData(), "client_id");
    return attempt(async () => {
      await event.locals.femme.deleteAuthorization(id);
      return { revoked: true };
    });
  },
};
