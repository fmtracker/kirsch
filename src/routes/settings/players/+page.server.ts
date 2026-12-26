import { fail } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireUser(event);
  const { tokens } = await event.locals.femme.listTokens();
  return { tokens, welcome: event.url.searchParams.has("welcome") };
};

export const actions: Actions = {
  create: async (event) => {
    await requireUser(event);
    const name = field(await event.request.formData(), "name");
    if (!name) return fail(400, { message: "Name the player" });
    return attempt(async () => {
      const created = await event.locals.femme.createToken({ name });
      // Shown this once; femme keeps only its hash.
      return { token: created.token, name };
    });
  },
  revoke: async (event) => {
    await requireUser(event);
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(async () => {
      await event.locals.femme.deleteToken(id);
      return { revoked: true };
    });
  },
};
