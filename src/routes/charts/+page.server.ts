import { compared, replayed, rising } from "#lib/chart.ts";
import { pageNumber } from "#lib/page.ts";
import { chart } from "#lib/server/charts.ts";
import type { Item } from "#lib/server/femme/client.ts";
import type { PageServerLoad } from "./$types";

const size = 25;

export const load: PageServerLoad = async ({ url, locals }) => {
  const { femme } = locals;
  const asked = url.searchParams.get("kind");
  const kind: Item = asked === "albums" || asked === "tracks" ? asked : "artists";
  const days = url.searchParams.get("days") === "30" ? 30 : 7;
  const page = pageNumber(url);
  const user = await locals.getUser();
  const [found, top, longer, yours, recommended] = await Promise.all([
    chart(femme, kind, days, size, (page - 1) * size),
    page === 1 ? chart(femme, kind, days, 100) : [],
    // femme counts at most 30 days, so a month has nothing to compare with.
    days === 7 ? chart(femme, kind, 14, 100) : [],
    user &&
      femme.top(user.username, kind, {
        from: Math.floor(Date.now() / 1000) - days * 86_400,
        limit: 200,
      }),
    user && page === 1 && kind !== "albums" ? femme.recommendations(kind, 100) : null,
  ]);
  const own = yours && new Map(yours.items.map((item) => [item.id, item.plays]));
  // Recommendations are never what someone played.
  const unheard = new Set(recommended?.items.map(({ item }) => item.id));
  return {
    kind,
    days,
    page,
    start: (page - 1) * size + 1,
    more: found.length === size,
    items: compared(found, longer).map((item) => ({ ...item, yours: own?.get(item.id) ?? 0 })),
    signedIn: user !== null,
    rising: rising(compared(top, longer), 5),
    replayed: replayed(top, 5),
    unheard: top.filter(({ id }) => unheard.has(id)).slice(0, 5),
  };
};
