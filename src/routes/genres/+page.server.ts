import { pageNumber } from "#lib/page.ts";
import { type Period, parsePeriod, rangeOf } from "#lib/period.ts";
import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

/** What the visitor plays, over a span; null without an account or a play. */
async function listening(locals: App.Locals, period: Period) {
  const user = await locals.getUser();
  if (!user?.has_plays) return null;
  const range = {
    ...rangeOf(period, Math.floor(Date.now() / 1000)),
    tz: locals.timeZone,
    limit: 200,
  };
  const [genres, countries] = await Promise.all([
    locals.femme.top(user.username, "genres", range),
    locals.femme.top(user.username, "countries", range),
  ]);
  return {
    genres: genres.items.flatMap(({ id, name, plays }) =>
      id === undefined ? [] : [{ id, name, plays }],
    ),
    countries: countries.items,
  };
}

export const load: PageServerLoad = async ({ url, locals, depends }) => {
  depends("app:tz");
  const q = url.searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const page = pageNumber(url);
  const period = parsePeriod(url.searchParams.get("period"), "all");
  const [{ genres }, yours] = await Promise.all([
    locals.femme.listGenres({ q, limit: 200, offset: (page - 1) * 200 }),
    // A search, or a further page of the list, is about the list alone. Awaited and not streamed,
    // so that the bubbles stay on the page and change size when the period does.
    q || page > 1 ? null : settled(listening(locals, period)),
  ]);
  return { q, page, period, genres, yours };
};
