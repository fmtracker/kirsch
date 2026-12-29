import { fail } from "@sveltejs/kit";
import * as v from "valibot";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

const pin = v.object({ id: v.number(), note: v.nullable(v.string()) });
const sent = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ albums: v.array(pin), track: v.nullable(pin) }),
);

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  return { pins: await event.locals.femme.pins(user.username) };
};

export const actions: Actions = {
  default: async (event) => {
    await requireUser(event);
    const pins = v.safeParse(sent, field(await event.request.formData(), "pins"));
    if (!pins.success) return fail(400, { message: "Those pins cannot be read" });
    return attempt(async () => {
      await event.locals.femme.setPins(pins.output);
    });
  },
};
