import type { RequestEvent } from "@sveltejs/kit";
import { attempt, field } from "./attempt.ts";
import { requireUser } from "./session.ts";

/** The form that is on every page with shouts. */
export const shoutActions = {
  shout: async (event: RequestEvent<{ username: string }>) => {
    await requireUser(event);
    const body = field(await event.request.formData(), "body");
    return attempt(async () => {
      await event.locals.femme.shout(event.params.username, body);
      return { sent: true };
    });
  },
};
