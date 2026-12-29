import type { RequestEvent } from "@sveltejs/kit";
import { renderShout } from "./about.ts";
import { attempt, field } from "./attempt.ts";
import type { Femme } from "./femme/client.ts";
import { requireUser } from "./session.ts";

/** The shouts on a profile, ready to show. */
export async function shoutsOn(femme: Femme, ...query: Parameters<Femme["listShouts"]>) {
  const { items, next } = await femme.listShouts(...query);
  return { items: items.map((shout) => ({ ...shout, html: renderShout(shout.body) })), next };
}

/** The form that is on every page with shouts. */
export const shoutActions = {
  shout: async (event: RequestEvent<{ username: string }>) => {
    await requireUser(event);
    const form = await event.request.formData();
    const kind = field(form, "item_kind");
    const item =
      kind === "albums" || kind === "tracks"
        ? { kind: kind as "albums" | "tracks", id: Number(field(form, "item_id")) }
        : null;
    return attempt(async () => {
      await event.locals.femme.shout(event.params.username, { body: field(form, "body"), item });
      return { sent: true };
    });
  },
};
