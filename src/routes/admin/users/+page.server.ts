import { listQuery, requireAdmin } from "#lib/server/admin.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "moderator");
  const query = listQuery(event.url);
  const asked = event.url.searchParams.get("filter");
  const filter = asked === "suspended" || asked === "staff" ? asked : "all";
  return {
    q: query.q ?? "",
    filter,
    users: await event.locals.femme.adminUsers({ ...query, filter }),
  };
};
