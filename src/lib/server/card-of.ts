import { createHash } from "node:crypto";
import { nameOf } from "#lib/people.ts";
import { coverOf } from "#lib/picture.ts";
import { ArtStore, artOf, type Picture } from "./art.ts";
import { cardSvg } from "./card.ts";
import type { Femme } from "./femme/client.ts";
import type { NowPlaying } from "./femme/schemas.ts";
import { draw } from "./preview/preview.ts";
import { writable } from "./preview/svg.ts";

/** A cover someone chose can be large, and the card holds it. */
const mostBytes = 300_000;

const drawn = new ArtStore({ limit: 2, maxBytes: 16 * 1024 * 1024 });

async function coverFor(femme: Femme, play: NowPlaying): Promise<string | null> {
  const usable = (picture: Picture | null) =>
    picture && !picture.placeholder && picture.body.byteLength <= mostBytes ? picture : null;
  const own = /^\/art\/covers\/(\w+)$/.exec(coverOf(play));
  const { album, artist } = play;
  const picture =
    usable(own && (await artOf(femme, "covers", own[1]!, "medium").catch(() => null))) ??
    usable(
      await artOf(femme, album ? "albums" : "artists", (album ?? artist).id, "medium").catch(
        () => null,
      ),
    );
  return picture && `data:${picture.type};base64,${Buffer.from(picture.body).toString("base64")}`;
}

/**
 * What someone plays, or played last, as a picture for other sites. As a PNG it has one font, which
 * leaves out a title or name it has no letters for. Whoever sees it is not known, so nothing private
 * can be on it.
 */
export async function cardOf(locals: App.Locals, username: string, type: "svg" | "png") {
  const femme = locals.anonymous;
  const [profile, site] = await Promise.all([femme.getProfile(username), locals.getSite()]);
  const play = profile.now_playing ?? profile.last_played;
  const png = type === "png";
  const text = (value: string) => {
    const composed = value.normalize("NFC");
    return png && !writable.test(composed) ? "" : composed;
  };
  const svg = cardSvg({
    name: text(nameOf(profile)) || profile.username,
    label: profile.now_playing ? "Listening now" : play ? "Last played" : "",
    title: play ? text(play.track.title) : "Nothing to show",
    artist: play ? text(play.artist.name) : "",
    playing: profile.now_playing !== null,
    cover: play && profile.widget.cover ? await coverFor(femme, play) : null,
    accent: profile.accent_color ?? site.accent,
    theme: png ? { ...profile.theme, font: "standard" } : profile.theme,
    address: site.address,
  });
  let body: BodyInit = svg;
  if (png) {
    const key = createHash("sha256").update(svg).digest("hex");
    body = (
      await drawn.get(key, async () => ({
        body: await draw(svg, 2),
        type: "image/png",
        placeholder: false,
      }))
    ).body;
  }
  return new Response(body, {
    headers: {
      "content-type": png ? "image/png" : "image/svg+xml",
      "cache-control": "public, max-age=30",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
    },
  });
}
