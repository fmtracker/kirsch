import { listQuery, requireAdmin } from "#lib/server/admin.ts";
import type { PageServerLoad } from "./$types";
import { sentence } from "./sentence.ts";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "owner");
  const { before, limit } = listQuery(event.url);
  const { items, next } = await event.locals.femme.adminLog({ before, limit });
  return {
    entries: items.map((entry) => ({
      id: entry.id,
      at: entry.at,
      admin: entry.admin,
      ...sentence(entry),
    })),
    next,
    now: Math.floor(Date.now() / 1000),
  };
};
