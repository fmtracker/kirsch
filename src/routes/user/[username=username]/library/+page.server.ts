import { fail } from "@sveltejs/kit";
import { instantOf, nextDay } from "#lib/period.ts";
import { friendly } from "#lib/server/errors.ts";
import { FemmeError } from "#lib/server/femme/client.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const asked = (name: string) => {
    const value = url.searchParams.get(name) ?? "";
    return instantOf(value, locals.timeZone) === null ? "" : value.slice(0, 10);
  };
  const from = asked("from");
  const to = asked("to");
  const history = await locals.femme.history(params.username, {
    limit: 50,
    before: url.searchParams.get("before") ?? undefined,
    from: from ? instantOf(from, locals.timeZone)! : undefined,
    // The last day is part of the range.
    to: to ? instantOf(nextDay(to), locals.timeZone)! : undefined,
  });
  return { from, to, scrobbles: history.scrobbles, next: history.next };
};

const refused: Record<string, string> = {
  duplicate: "That play exists already",
  too_short: "That play is too short to count",
  bad_artist: "That is not an artist name",
  bad_track: "That is not a track name",
  too_old: "That is too long ago",
  too_new: "That is in the future",
};

export const actions: Actions = {
  add: async (event) => {
    const user = await requireUser(event);
    const form = await event.request.formData();
    const text = (name: string) => {
      const value = form.get(name);
      return typeof value === "string" ? value.trim() : "";
    };
    const values = {
      artist: text("artist"),
      title: text("title"),
      album: text("album"),
      at: text("at"),
    };
    if (!values.artist || !values.title)
      return fail(400, { ...values, message: "Give the artist and the track" });
    const listened_at = values.at
      ? instantOf(values.at, event.locals.timeZone)
      : Math.floor(Date.now() / 1000);
    if (listened_at === null)
      return fail(400, { ...values, message: "That is not a date and time" });
    try {
      const { results } = await event.locals.femme.submitScrobbles([
        {
          artist: values.artist,
          title: values.title,
          album: values.album || null,
          listened_at,
          client: "fmtracker web",
        },
      ]);
      const [result] = results;
      if (result !== "accepted")
        return fail(400, { ...values, message: refused[result ?? ""] ?? "Not added" });
      // Without scripts the page comes with this answer, and would go by what was true before.
      user.has_plays = true;
    } catch (error) {
      if (!(error instanceof FemmeError)) throw error;
      return fail(error.status, { ...values, message: friendly(error) });
    }
    return { done: "Added" };
  },
};
