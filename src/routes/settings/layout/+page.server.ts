import { fail } from "@sveltejs/kit";
import * as v from "valibot";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

const sent = v.pipe(
  v.string(),
  v.parseJson(),
  v.array(
    v.object({
      type: v.string(),
      width: v.string(),
      visibility: v.picklist(["everyone", "me"]),
    }),
  ),
);

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { layout, about } = await event.locals.femme.getProfile(user.username);
  return { username: user.username, layout, hasAbout: about !== null };
};

export const actions: Actions = {
  default: async (event) => {
    await requireUser(event);
    const layout = v.safeParse(sent, field(await event.request.formData(), "layout"));
    if (!layout.success) return fail(400, { message: "That layout cannot be read" });
    return attempt(async () => {
      await event.locals.femme.updateMe({ layout: layout.output });
    });
  },
};
