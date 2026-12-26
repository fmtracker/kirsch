/** A Wrapped: the listening of one calendar year or month, told as slides. */
import { dateFormat } from "./format.ts";
import { calendarDate, instantOf } from "./period.ts";

export type Span = { year: number; month: number | null };

const two = (value: number) => String(value).padStart(2, "0");

/** "2026" or "2026-03". */
export function parseSpan(text: string): Span | null {
  const match = /^(20\d\d)(?:-(0[1-9]|1[0-2]))?$/.exec(text);
  if (!match) return null;
  return { year: Number(match[1]), month: match[2] ? Number(match[2]) : null };
}

export const spanKey = ({ year, month }: Span) =>
  month === null ? `${year}` : `${year}-${two(month)}`;

export function spanName({ year, month }: Span): string {
  if (month === null) return `${year}`;
  return dateFormat("UTC", { month: "long", year: "numeric" }).format(Date.UTC(year, month - 1));
}

/** The first instant of the span and of the one after it, on the viewer's calendar. */
export function spanRange({ year, month }: Span, timeZone: string): { from: number; to: number } {
  const start = (y: number, m: number) => instantOf(`${y}-${two(m)}-01`, timeZone)!;
  if (month === null) return { from: start(year, 1), to: start(year + 1, 1) };
  return {
    from: start(year, month),
    to: month === 12 ? start(year + 1, 1) : start(year, month + 1),
  };
}

/** Every year and month from the first play to today, newest first. */
export function spansSince(
  first: number,
  now: number,
  timeZone: string,
): { year: Span; months: Span[] }[] {
  const from = calendarDate(first, timeZone);
  const to = calendarDate(now, timeZone);
  const years = [];
  for (let year = to.getUTCFullYear(); year >= from.getUTCFullYear(); year--) {
    const low = year === from.getUTCFullYear() ? from.getUTCMonth() + 1 : 1;
    const high = year === to.getUTCFullYear() ? to.getUTCMonth() + 1 : 12;
    const months: Span[] = [];
    for (let month = high; month >= low; month--) months.push({ year, month });
    years.push({ year: { year, month: null }, months });
  }
  return years;
}

export type Entry = {
  id?: number | undefined;
  name: string;
  artist?: string | undefined;
  plays: number;
};

export type Stats = {
  plays: number;
  artists: number;
  albums: number;
  tracks: number;
  longestStreak: number;
  topArtists: Entry[];
  topTracks: Entry[];
  topAlbums: Entry[];
  genres: Entry[];
  /** Plays of each hour of the day, 0 to 23. */
  hours: number[];
  /** Months of a year, or days of a month, that have plays. */
  buckets: { bucket: string; plays: number }[];
};

export type Slide =
  | { kind: "intro" }
  | { kind: "plays"; plays: number; artists: number; albums: number; tracks: number }
  | { kind: "artist"; artist: Entry }
  | { kind: "artists"; entries: Entry[] }
  | { kind: "tracks"; entries: Entry[] }
  | { kind: "album"; album: Entry }
  | { kind: "genres"; entries: Entry[] }
  | { kind: "clock"; hours: number[]; peak: number }
  | { kind: "peak"; bucket: string; plays: number; streak: number }
  | { kind: "summary" };

/** The slides there is something to say on; none at all without a play. */
export function slidesOf(stats: Stats): Slide[] {
  if (stats.plays === 0) return [];
  const [artist] = stats.topArtists;
  const [album] = stats.topAlbums;
  const best = stats.buckets.reduce<Stats["buckets"][number] | null>(
    (most, entry) => (most === null || entry.plays > most.plays ? entry : most),
    null,
  );
  const slides: (Slide | false | null | undefined)[] = [
    { kind: "intro" },
    {
      kind: "plays",
      plays: stats.plays,
      artists: stats.artists,
      albums: stats.albums,
      tracks: stats.tracks,
    },
    artist && { kind: "artist", artist },
    stats.topArtists.length > 1 && { kind: "artists", entries: stats.topArtists },
    stats.topTracks.length > 0 && { kind: "tracks", entries: stats.topTracks },
    album && { kind: "album", album },
    stats.genres.length > 0 && { kind: "genres", entries: stats.genres },
    { kind: "clock", hours: stats.hours, peak: stats.hours.indexOf(Math.max(...stats.hours)) },
    best && { kind: "peak", ...best, streak: stats.longestStreak },
    { kind: "summary" },
  ];
  return slides.filter((slide) => !!slide);
}
