import type { LogEntry } from "#lib/server/femme/schemas.ts";
import { labelOf } from "../settings/labels.ts";

/** What stands between the admin and the target of an action. */
const verbs: Record<string, string> = {
  "user.edit": "edited the profile of",
  "user.suspend": "suspended",
  "user.unsuspend": "lifted the suspension of",
  "user.sign_out": "signed out everywhere",
  "user.reset": "made a password reset link for",
  "user.delete": "deleted the account of",
  "user.avatar": "removed the avatar of",
  "user.banner": "removed the banner of",
  "user.background": "removed the background of",
  "user.pins": "emptied the shelf of",
  "user.eras": "removed the eras of",
  "admin.add": "gave a role to",
  "admin.remove": "took the role of",
  "shout.delete": "removed a shout by",
  "playlist.edit": "edited playlist",
  "playlist.delete": "removed playlist",
  "app.delete": "removed the app",
  "artist.edit": "edited artist",
  "artist.merge": "merged artist",
  "artist.split": "split off artist",
  "artist.lookup": "asked for a new lookup of artist",
  "artist.picture": "changed the picture of artist",
  "album.edit": "edited album",
  "album.merge": "merged album",
  "album.picture": "changed the picture of album",
  "track.edit": "edited track",
  "track.merge": "merged track",
  "track.lookup": "asked for a new lookup of track",
  "setting.change": "changed the setting",
  "art.refetch": "re-fetched",
};

type Said = { verb: string; target: string; href: string | null; detail: string | null };

/** An entry of the log in words. An action that is not known yet shows by its name. */
export function sentence({ action, target, detail }: LogEntry): Said {
  const [thing = "", did = ""] = action.split(".");
  const said = { verb: verbs[action] ?? action, target: target ?? "", href: null, detail };
  if (target === null) return said;
  if (thing === "setting") return { ...said, target: labelOf(target).name };
  if (thing === "user" || thing === "admin" || thing === "shout")
    return { ...said, href: action === "user.delete" ? null : `/admin/users/${target}` };
  if (thing === "app") return said;
  if (thing === "playlist")
    return { ...said, href: did === "delete" ? null : `/playlist/${target}` };
  if (thing === "artist" || thing === "album" || thing === "track") {
    const page = `/admin/music/${thing}s`;
    // A merged item is gone, and what stands in its place is the detail.
    if (did === "merge" && detail !== null)
      return {
        verb: `merged ${thing} ${target} into`,
        target: detail,
        href: /^\d+$/.test(detail) ? `${page}/${detail}` : null,
        detail: null,
      };
    return { ...said, href: `${page}/${target}` };
  }
  return said;
}
