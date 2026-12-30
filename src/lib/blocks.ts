import CalendarCheck from "phosphor-svelte/lib/CalendarCheckIcon";
import CalendarDots from "phosphor-svelte/lib/CalendarDotsIcon";
import ChartBar from "phosphor-svelte/lib/ChartBarIcon";
import ChatCircle from "phosphor-svelte/lib/ChatCircleIcon";
import Books from "phosphor-svelte/lib/BooksIcon";
import Clock from "phosphor-svelte/lib/ClockIcon";
import Globe from "phosphor-svelte/lib/GlobeHemisphereWestIcon";
import Hourglass from "phosphor-svelte/lib/HourglassIcon";
import Heart from "phosphor-svelte/lib/HeartIcon";
import History from "phosphor-svelte/lib/ClockCounterClockwiseIcon";
import Microphone from "phosphor-svelte/lib/MicrophoneStageIcon";
import Music from "phosphor-svelte/lib/MusicNotesIcon";
import Playlist from "phosphor-svelte/lib/PlaylistIcon";
import Seal from "phosphor-svelte/lib/SealIcon";
import Star from "phosphor-svelte/lib/StarIcon";
import Tag from "phosphor-svelte/lib/TagIcon";
import UserCircle from "phosphor-svelte/lib/UserCircleIcon";
import Vinyl from "phosphor-svelte/lib/VinylRecordIcon";
import type { Icon } from "./icon.ts";

/** The parts of a profile. `timed` ones are about the period that is chosen on the page. */
export const blocks = {
  song: { name: "Song of my life", icon: Star },
  shelf: { name: "Shelf", icon: Books },
  about: { name: "About me", icon: UserCircle },
  shouts: { name: "Shouts", icon: ChatCircle },
  plays: { name: "Last plays", icon: History },
  stats: { name: "In numbers", icon: ChartBar, timed: true },
  artists: { name: "Top artists", icon: Microphone, timed: true },
  albums: { name: "Top albums", icon: Vinyl, timed: true },
  tracks: { name: "Top tracks", icon: Music, timed: true },
  clock: { name: "Listening clock", icon: Clock, timed: true },
  genres: { name: "Top genres", icon: Tag, timed: true },
  countries: { name: "Where the music comes from", icon: Globe, timed: true },
  weekdays: { name: "Weekdays", icon: CalendarDots, timed: true },
  year: { name: "The last year", icon: CalendarCheck },
  loved: { name: "Loved tracks", icon: Heart },
  playlists: { name: "Playlists", icon: Playlist },
  eras: { name: "Eras", icon: Hourglass },
  emblem: { name: "Emblem", icon: Seal },
} satisfies Record<string, { name: string; icon: Icon; timed?: true }>;
export type BlockType = keyof typeof blocks;

/** How much of a row a block takes on a wide screen. */
export const widths = {
  full: { name: "Full row", short: "1/1", share: 1 },
  wide: { name: "Three fifths of a row", short: "3/5", share: 0.6 },
  half: { name: "Half a row", short: "1/2", share: 0.5 },
  narrow: { name: "Two fifths of a row", short: "2/5", share: 0.4 },
};
export type Width = keyof typeof widths;

/** With `me`, nobody but the owner of the profile gets the block. */
export type Placed = { type: BlockType; width: Width; visibility: "everyone" | "me" };

export const isTimed = (type: BlockType) => "timed" in blocks[type];

/** The profile of whoever has not arranged it. Without a text about them, the last plays stand there. */
export const standard = (hasAbout: boolean): Placed[] =>
  (
    [
      { type: "song", width: "full" },
      { type: "shelf", width: "full" },
      { type: "eras", width: "full" },
      { type: hasAbout ? "about" : "plays", width: "wide" },
      { type: "shouts", width: "narrow" },
      { type: "stats", width: "full" },
      { type: "artists", width: "full" },
      { type: "albums", width: "full" },
      { type: "tracks", width: "half" },
      { type: "clock", width: "half" },
      ...(hasAbout ? [{ type: "plays", width: "full" } as const] : []),
    ] satisfies Omit<Placed, "visibility">[]
  ).map((block) => ({ ...block, visibility: "everyone" }));

/** The blocks of a profile as femme has them. It may know some that this site does not yet. */
export const layoutOf = (
  stored: { type: string; width: string; visibility: "everyone" | "me" }[] | null,
  hasAbout: boolean,
): Placed[] =>
  stored?.filter(
    (block): block is Placed =>
      Object.hasOwn(blocks, block.type) && Object.hasOwn(widths, block.width),
  ) ?? standard(hasAbout);
