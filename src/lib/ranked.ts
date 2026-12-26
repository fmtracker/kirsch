import type { Ranked } from "./items.ts";
import type { TopItem } from "./server/femme/schemas.ts";

type Kind = "artists" | "albums" | "tracks" | "genres" | "countries" | "years";

const regions = new Intl.DisplayNames("en", { type: "region" });
const pages: Partial<Record<Kind, string>> = {
  artists: "artist",
  albums: "album",
  tracks: "track",
  genres: "genres",
};

/** A user's top list as entries of a ranked list. */
export function ranked(kind: Kind, items: TopItem[]): Ranked[] {
  return items.map((item) => {
    const path = pages[kind];
    return {
      key: item.id ?? item.name,
      name:
        kind === "countries" && /^[A-Z]{2}$/.test(item.name)
          ? (regions.of(item.name) ?? item.name)
          : item.name,
      href: path && item.id !== undefined ? `/${path}/${item.id}` : undefined,
      sub: item.artist,
      count: item.plays,
      art:
        (kind === "artists" || kind === "albums") && item.id !== undefined
          ? { kind, id: item.id }
          : undefined,
    };
  });
}
