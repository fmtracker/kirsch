import Link from "@tabler/icons-svelte-runes/icons/link";
import Spotify from "@tabler/icons-svelte-runes/icons/brand-spotify";
import type { Component } from "svelte";
import SpotifyApp from "./components/SpotifyApp.svelte";
import type { Icon } from "./icon.ts";

type Service = {
  name: string;
  icon: Icon;
  /** How to make the app there that an account is connected through. */
  steps?: Component<{ redirectUri: string }>;
};

/** How the services that femme can connect look here. */
const services: Record<string, Service> = {
  spotify: { name: "Spotify", icon: Spotify, steps: SpotifyApp },
};

/** One that femme knows before this site does still shows. */
export const serviceOf = (key: string): Service =>
  services[key] ?? { name: key.charAt(0).toUpperCase() + key.slice(1), icon: Link };
