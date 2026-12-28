import { changeRole, requireAdmin } from "#lib/server/admin.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "owner");
  return { admins: (await event.locals.femme.listAdmins()).items };
};

export const actions: Actions = { role: changeRole };
