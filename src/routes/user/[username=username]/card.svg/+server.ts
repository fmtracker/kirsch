import { coverOf } from "#lib/picture.ts";
import { artOf, type Picture } from "#lib/server/art.ts";
import { cardSvg } from "#lib/server/card.ts";
import type { NowPlaying } from "#lib/server/femme/schemas.ts";
import { nameOf } from "#lib/people.ts";
import type { RequestHandler } from "./$types";

/** A cover someone chose can be large, and the card holds it. */
const mostBytes = 300_000;

export const GET: RequestHandler = async ({ params, locals }) => {
  // Without a session: whoever sees the card is not known.
  const femme = locals.anonymous;
  const [profile, site] = await Promise.all([femme.getProfile(params.username), locals.getSite()]);
  const play = profile.now_playing ?? profile.last_played;
  const cover = play && profile.widget.cover ? await coverFor(play) : null;

  async function coverFor(of: NowPlaying): Promise<string | null> {
    const own = /^\/art\/covers\/(\w+)$/.exec(coverOf(of));
    const found =
      (own && (await artOf(femme, "covers", own[1]!, "small").catch(() => null))) ?? null;
    const usable = (picture: Picture | null) =>
      picture && !picture.placeholder && picture.body.byteLength <= mostBytes ? picture : null;
    const picture =
      usable(found) ??
      usable(
        await artOf(
          femme,
          of.album ? "albums" : "artists",
          of.album?.id ?? of.artist.id,
          "small",
        ).catch(() => null),
      );
    return picture && `data:${picture.type};base64,${Buffer.from(picture.body).toString("base64")}`;
  }

  const svg = cardSvg({
    name: nameOf(profile),
    label: profile.now_playing ? "Listening now" : play ? "Last played" : "",
    title: play?.track.title ?? "Nothing to show",
    artist: play?.artist.name ?? "",
    playing: profile.now_playing !== null,
    cover,
    accent: profile.accent_color ?? site.accent,
    theme: profile.theme,
    address: site.address,
  });
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml",
      "cache-control": "public, max-age=30",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
    },
  });
};
