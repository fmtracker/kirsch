import { date } from "./format.ts";
import { ownImage } from "./people.ts";
import { instantOf, nextDay } from "./period.ts";
import type { Era } from "./server/femme/schemas.ts";

type Days = Pick<Era, "from" | "to">;

/** The instants an era lies between. Its last day belongs to it. */
export function rangeOfEra({ from, to }: Days, timeZone: string): { from: number; to?: number } {
  const start = instantOf(from, timeZone)!;
  return to === null ? { from: start } : { from: start, to: instantOf(nextDay(to), timeZone)! };
}

/** The days of an era as people write them. */
export function daysOf({ from, to }: Days): string {
  const written = (day: string) => date(Date.parse(`${day}T12:00:00Z`) / 1000, "UTC");
  if (from === to) return written(from);
  return to === null ? `Since ${written(from)}` : `${written(from)} to ${written(to)}`;
}

/** What stands for an era: its banner, or the covers of its top albums. */
export const picturesOf = (era: Pick<Era, "banner" | "albums">): string[] =>
  era.banner
    ? [ownImage(era.banner)]
    : era.albums.map((album) => `/art/albums/${album.id}?size=medium`);
