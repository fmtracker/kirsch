import Binoculars from "phosphor-svelte/lib/BinocularsIcon";
import Code from "phosphor-svelte/lib/CodeIcon";
import Flame from "phosphor-svelte/lib/FlameIcon";
import Flask from "phosphor-svelte/lib/FlaskIcon";
import Globe from "phosphor-svelte/lib/GlobeHemisphereWestIcon";
import Headphones from "phosphor-svelte/lib/HeadphonesIcon";
import Medal from "phosphor-svelte/lib/MedalIcon";
import Microphone from "phosphor-svelte/lib/MicrophoneStageIcon";
import { count } from "./format.ts";
import type { Icon } from "./icon.ts";
import type { Badge } from "./server/femme/schemas.ts";

type Kind = {
  icon: Icon;
  title: (badge: Pick<Badge, "value" | "artist">) => string;
  /** What earns it. */
  feat: string;
  /** Plays do not earn it, so settings list it only for those who have it. */
  given?: true;
};

/** The most a profile shows. */
export const mostShown = 3;

export const badges: Record<Badge["kind"], Kind> = {
  developer: {
    icon: Code,
    title: () => "Developer",
    feat: "Builds and runs fmtracker",
    given: true,
  },
  beta: {
    icon: Flask,
    title: () => "Beta",
    feat: "Joined on 25 or 26 December 2026, by UTC",
    given: true,
  },
  early: {
    icon: Binoculars,
    title: ({ value, artist }) =>
      `Early to ${artist?.name ?? "an artist"}${value > 1 ? ` and ${count(value - 1)} more` : ""}`,
    feat: "Play an artist here before 100 others do, and see them get there",
  },
  streak: {
    icon: Flame,
    title: ({ value }) => `${count(value)}-day streak`,
    feat: "Play something 30, 100, 365 or 1,000 days in a row, by UTC",
  },
  devoted: {
    icon: Medal,
    title: ({ value, artist }) => `${count(value)} plays of ${artist?.name ?? "one artist"}`,
    feat: "Play one artist 500, 1,000 or 5,000 times",
  },
  plays: {
    icon: Headphones,
    title: ({ value }) => `${count(value)} plays`,
    feat: "Reach 10,000, 50,000, 100,000 or 250,000 plays",
  },
  artists: {
    icon: Microphone,
    title: ({ value }) => `${count(value)} artists`,
    feat: "Play 1,000, 2,500, 5,000 or 10,000 artists",
  },
  countries: {
    icon: Globe,
    title: ({ value }) => `Music from ${count(value)} countries`,
    feat: "Play artists from 25, 50 or 100 countries",
  },
};
