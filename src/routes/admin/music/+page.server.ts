import { listQuery, requireAdmin } from "#lib/server/admin.ts";
import { art } from "#lib/server/art.ts";
import { attempt } from "#lib/server/attempt.ts";
import type { Item } from "#lib/server/femme/client.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "owner");
  const { q = "", limit } = listQuery(event.url);
  const asked = event.url.searchParams.get("kind");
  const kind: Item = asked === "albums" || asked === "tracks" ? asked : "artists";
  const found = q ? await event.locals.femme.search(q, { kind, limit }) : null;
  return { q, kind, items: found && (found[kind] ?? []) };
};

export const actions: Actions = {
  refetch: async (event) => {
    await requireAdmin(event, "owner");
    return attempt(
      async () => {
        await event.locals.femme.refetchArt();
        art.forgetAll();
        return {
          of: "refetch",
          done: "All covers are re-fetched as they are shown. Browsers may show old ones for an hour.",
        };
      },
      { of: "refetch" },
    );
  },
};
