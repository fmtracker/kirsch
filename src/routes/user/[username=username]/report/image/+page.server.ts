import { parsePeriod, rangeOf } from "#lib/period.ts";
import { type Card, type Part, parts } from "#lib/report-card.ts";
import type { TopKind } from "#lib/server/femme/client.ts";
import { perNumber } from "#lib/server/hours.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const { femme, timeZone } = locals;
  const name = params.username;
  const period = parsePeriod(url.searchParams.get("period"), "30d");
  const range = { ...rangeOf(period, Math.floor(Date.now() / 1000)), tz: timeZone };
  const asked = url.searchParams.get("of");
  const part = (Object.keys(parts) as Part[]).find((one) => one === asked) ?? "summary";
  const top = async (kind: TopKind, limit: number) =>
    (await femme.top(name, kind, { ...range, limit })).items;

  const load = async (): Promise<Card> => {
    if (part === "summary") {
      const [summary, artists, tracks] = await Promise.all([
        femme.summary(name, range),
        top("artists", 5),
        top("tracks", 5),
      ]);
      const id = artists[0]?.id;
      return {
        part,
        summary,
        artists,
        tracks,
        art: id === undefined ? null : { kind: "artists", id },
      };
    }
    if (part === "when") {
      const [hours, weekdays] = await Promise.all([
        femme.activity(name, "hour_of_day", range),
        femme.activity(name, "weekday", range),
      ]);
      // Monday is 1.
      return {
        part,
        hours: perNumber(hours, 0, 24),
        weekdays: perNumber(weekdays, 1, 7),
        art: null,
      };
    }
    const items = await top(part, 10);
    const id = items[0]?.id;
    if (id === undefined) return { part, items, art: null };
    if (part === "artists" || part === "albums") return { part, items, art: { kind: part, id } };
    if (part !== "tracks") return { part, items, art: null };
    // A top track does not say whose picture it has. It is decoration, so a failure leaves it out.
    const artist = await femme.getTrack(id).then(
      (track) => track.artist.id,
      () => null,
    );
    return { part, items, art: artist === null ? null : { kind: "artists", id: artist } };
  };
  return { period, card: await load() };
};
