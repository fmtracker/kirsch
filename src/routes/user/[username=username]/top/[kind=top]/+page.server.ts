import { pageNumber } from "#lib/page.ts";
import { parsePeriod, rangeOf } from "#lib/period.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const period = parsePeriod(url.searchParams.get("period"), "30d");
  const page = pageNumber(url);
  const { items } = await locals.femme.top(params.username, params.kind, {
    ...rangeOf(period, Math.floor(Date.now() / 1000)),
    tz: locals.timeZone,
    limit: 50,
    offset: (page - 1) * 50,
  });
  return { kind: params.kind, period, page, items };
};
