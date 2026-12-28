import { requireAdmin } from "#lib/server/admin.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "moderator");
  return { overview: await event.locals.femme.adminOverview() };
};
