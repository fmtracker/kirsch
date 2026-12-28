import { listQuery, requireAdmin } from "#lib/server/admin.ts";
import type { Item } from "#lib/server/femme/client.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "owner");
  const { q = "", limit } = listQuery(event.url);
  const asked = event.url.searchParams.get("kind");
  const kind: Item = asked === "albums" || asked === "tracks" ? asked : "artists";
  const found = q ? await event.locals.femme.search(q, { kind, limit }) : null;
  return { q, kind, items: found && (found[kind] ?? []) };
};
