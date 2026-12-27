import { error, redirect, type RequestEvent } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

/** For everyone else there is no such page. femme checks each request again. */
async function requireAdmin(event: Pick<RequestEvent, "locals" | "url">) {
  const user = await requireUser(event);
  if (!user.is_admin) error(404, "Nothing here");
  return user;
}

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event);
  const { femme } = event.locals;
  const [overview, admins] = await Promise.all([femme.adminOverview(), femme.listAdmins()]);
  return { overview, admins: admins.items };
};

export const actions: Actions = {
  add: async (event) => {
    await requireAdmin(event);
    const username = field(await event.request.formData(), "username");
    return attempt(async () => {
      await event.locals.femme.addAdmin(username);
      return { added: username };
    });
  },
  remove: async (event) => {
    const user = await requireAdmin(event);
    const username = field(await event.request.formData(), "username");
    const result = await attempt(async () => {
      await event.locals.femme.removeAdmin(username);
      return { removed: username };
    });
    // The page is gone for whoever removed themselves.
    if ("removed" in result && username === user.username) redirect(303, "/home");
    return result;
  },
};
