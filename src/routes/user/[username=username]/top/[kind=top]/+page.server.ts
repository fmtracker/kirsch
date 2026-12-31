import { pageNumber } from "#lib/page.ts";
import { parsePeriod, rangeOf } from "#lib/period.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const asked = params.kind === "tracks" ? (url.searchParams.get("artist") ?? "") : "";
  const id = /^[1-9]\d{0,14}$/.test(asked) ? Number(asked) : undefined;
  const period = parsePeriod(url.searchParams.get("period"), id ? "all" : "30d");
  const page = pageNumber(url);
  const [artist, { items }] = await Promise.all([
    id ? locals.femme.getArtist(id) : null,
    locals.femme.top(params.username, params.kind, {
      ...rangeOf(period, Math.floor(Date.now() / 1000)),
      tz: locals.timeZone,
      artist: id,
      limit: 50,
      offset: (page - 1) * 50,
    }),
  ]);
  return {
    kind: params.kind,
    period,
    page,
    items,
    artist: artist && { id: artist.id, name: artist.name },
  };
};
