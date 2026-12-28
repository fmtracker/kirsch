/** What the admins chose for the whole site: its name, texts, colour, features and limits. */
import { defaultAccent } from "#lib/accent.ts";
import type { Site } from "./femme/schemas.ts";
import { safeNext } from "./session.ts";

const lifetime = 10_000;

/** Until femme has answered once. An empty text is written by the page that shows it. */
export const builtIn: Site = {
  name: "fmtracker",
  description: "",
  home_title: "",
  home_text: "",
  footer_text: "",
  address: "fm.elisiei.cc",
  accent: defaultAccent,
  banner: null,
  features: {
    sign_ups: true,
    shouts: true,
    playlists: true,
    imports: true,
    connections: true,
    pictures: true,
    apps: true,
  },
  limits: {
    shout_length: 1000,
    about_length: 10_000,
    playlist_tracks: 1000,
    playlist_members: 50,
    picture_bytes: 1024 * 1024,
  },
};

/** A path on this site or a web address, and null for anything else, such as `javascript:`. */
function safeLink(link: string | null): string | null {
  if (!link) return null;
  if (/^https?:\/\//i.test(link) && URL.canParse(link)) return link;
  return safeNext(link, "") || null;
}

/**
 * Asks once in ten seconds for everyone. Who comes later gets the last answer while the next is on
 * its way, so only the first visitor waits. Never fails: the last answer stays, or what is built in.
 */
export function keepSite(ask: () => Promise<Site>, now = Date.now): () => Promise<Site> {
  let kept: Site | null = null;
  let asked = -Infinity;
  let latest = Promise.resolve(builtIn);
  return () => {
    if (now() - asked >= lifetime) {
      asked = now();
      latest = ask().then(
        (site) =>
          (kept = {
            ...site,
            banner: site.banner && { ...site.banner, link: safeLink(site.banner.link) },
          }),
        () => kept ?? builtIn,
      );
    }
    return kept ? Promise.resolve(kept) : latest;
  };
}
