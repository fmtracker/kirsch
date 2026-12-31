import { error } from "@sveltejs/kit";
import { rangeOfEra } from "#lib/eras.ts";
import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals, depends }) => {
  depends("app:tz");
  const { femme, timeZone } = locals;
  const name = params.username;
  // The latest comes first.
  const eras = (await femme.eras(name, timeZone)).items;
  const at = eras.findIndex((era) => era.id === Number(params.id));
  const era = eras[at];
  if (!era) error(404, "There is no such era");
  const range = { ...rangeOfEra(era, timeZone), tz: timeZone };
  const top = (kind: "artists" | "albums" | "tracks", limit: number) =>
    settled(femme.top(name, kind, { ...range, limit }));
  // The page does not wait for these. They stream in after it, but are asked for right away.
  const later = {
    artists: top("artists", 9),
    albums: top("albums", 9),
    tracks: top("tracks", 10),
  };
  return {
    era,
    later: eras[at - 1] ?? null,
    earlier: eras[at + 1] ?? null,
    summary: await femme.summary(name, range),
    ...later,
  };
};
