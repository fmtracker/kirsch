import { error } from "@sveltejs/kit";
import { date } from "#lib/format.ts";
import { nameOf } from "#lib/people.ts";
import { ArtStore, artOf, artResponse } from "./art.ts";
import type { Femme } from "./femme/client.ts";
import { withLocale } from "./locale.ts";
import { milestoneSvg } from "./preview/milestone.ts";
import { draw } from "./preview/preview.ts";
import { writable } from "./preview/svg.ts";

const drawn = new ArtStore({ limit: 2, maxBytes: 32 * 1024 * 1024 });

/** A page asks for every picture at once, and counting someone's plays takes a while. */
const counted = new Map<string, ReturnType<Femme["milestones"]>>();

function milestonesOf(femme: Femme, username: string) {
  let found = counted.get(username);
  if (!found) {
    found = femme.milestones(username);
    counted.set(username, found);
    const forget = () => counted.delete(username);
    found.then(() => setTimeout(forget, 30_000), forget);
  }
  return found;
}

/** The picture of a milestone. `small` is for lists. */
export async function milestoneImage(
  { femme, getSite, timeZone }: App.Locals,
  username: string,
  plays: number,
  small: boolean,
) {
  // Asked every time, and as the visitor, so nobody gets what the profile would not show them.
  const [profile, site] = await Promise.all([femme.getProfile(username), getSite()]);
  const { items } = await milestonesOf(femme, profile.username);
  const milestone = items.find((one) => one.plays === plays);
  if (!milestone) error(404, "This milestone is not reached yet");

  const { album, artist, track, listened_at } = milestone;
  const accent = profile.accent_color ?? site.accent;
  const text = (value: string) => {
    const composed = value.normalize("NFC");
    return writable.test(composed) ? composed : "";
  };
  const card = {
    name: text(nameOf(profile)) || profile.username,
    plays,
    title: text(track.title),
    artist: text(artist.name),
    day: withLocale("en", () => date(listened_at, timeZone)),
    accent,
    address: site.address,
  };
  const art = [album ? "albums" : "artists", (album ?? artist).id] as const;
  const picture = await drawn.get(JSON.stringify([card, art, small]), async () => {
    const cover = await artOf(femme, ...art, "large").catch(() => null);
    const shown = cover && !cover.placeholder ? cover : null;
    const svg = withLocale("en", () =>
      milestoneSvg({
        ...card,
        cover: shown && `data:${shown.type};base64,${Buffer.from(shown.body).toString("base64")}`,
      }),
    );
    // Without its cover it is drawn again soon, as that may still be found.
    return { body: await draw(svg, small ? 0.5 : 1), type: "image/png", placeholder: !shown };
  });
  return artResponse(picture, `private, max-age=${picture.placeholder ? 300 : 3600}`);
}
