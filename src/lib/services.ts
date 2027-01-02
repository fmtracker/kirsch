import Link from "phosphor-svelte/lib/LinkIcon";
import Spotify from "phosphor-svelte/lib/SpotifyLogoIcon";
import type { Component } from "svelte";
import SpotifyApp from "./components/SpotifyApp.svelte";
import type { Icon } from "./icon.ts";

type Service = {
  name: string;
  icon: Icon;
  /** Of the brand. Without one the icon takes the colour of its text. */
  color?: string;
  /** How to make the app there that an account is connected through. */
  steps?: Component<{ redirectUri: string }>;
};

/** How the services that femme can connect look here. */
const services: Record<string, Service> = {
  spotify: { name: "Spotify", icon: Spotify, color: "#1ed760", steps: SpotifyApp },
};

/** One that femme knows before this site does still shows. */
export const serviceOf = (key: string): Service =>
  services[key] ?? { name: key.charAt(0).toUpperCase() + key.slice(1), icon: Link };
