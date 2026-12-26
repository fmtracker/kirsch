import { pageNumber } from "#lib/page.ts";
import { chart } from "#lib/server/charts.ts";
import type { Item } from "#lib/server/femme/client.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
  const asked = url.searchParams.get("kind");
  const kind: Item = asked === "albums" || asked === "tracks" ? asked : "artists";
  const days = url.searchParams.get("days") === "30" ? 30 : 7;
  const page = pageNumber(url);
  return { kind, days, page, items: await chart(locals.femme, kind, days, 50, (page - 1) * 50) };
};
