import { countryName } from "./countries.ts";
import type { Ranked } from "./items.ts";
import type { TopItem } from "./server/femme/schemas.ts";

type Kind = "artists" | "albums" | "tracks" | "genres" | "countries" | "years";

const pages: Partial<Record<Kind, string>> = {
  artists: "artist",
  albums: "album",
  tracks: "track",
  genres: "genres",
};

/** A user's top list as entries of a ranked list. Artists lead to their tracks on the page `tracks`. */
export function ranked(kind: Kind, items: TopItem[], tracks?: string): Ranked[] {
  return items.map((item) => {
    const path = pages[kind];
    return {
      key: item.id ?? item.name,
      name: kind === "countries" ? countryName(item.name) : item.name,
      href: path && item.id !== undefined ? `/${path}/${item.id}` : undefined,
      country: kind === "countries" ? item.name : undefined,
      sub: item.artist,
      count: item.plays,
      countHref: tracks && kind === "artists" ? `${tracks}&artist=${item.id}` : undefined,
      art:
        (kind === "artists" || kind === "albums" || kind === "tracks") && item.id !== undefined
          ? { kind, id: item.id }
          : undefined,
    };
  });
}
