import { fail } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  event.depends("app:tz");
  const user = await requireUser(event);
  const { femme, timeZone } = event.locals;
  return {
    username: user.username,
    eras: (await femme.eras(user.username, timeZone)).items,
    now: Math.floor(Date.now() / 1000),
    timeZone,
  };
};

const sent = (form: FormData) => ({
  title: field(form, "title"),
  from: field(form, "from"),
  to: field(form, "to") || null,
  note: field(form, "note") || null,
  color: form.has("own") ? field(form, "color") : null,
});

export const actions: Actions = {
  add: async (event) => {
    await requireUser(event);
    const era = sent(await event.request.formData());
    if (!era.from) return fail(400, { message: "Choose the first day" });
    return attempt(async () => {
      await event.locals.femme.addEra(era);
      return { done: `${era.title} is on your profile` };
    });
  },
  change: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const era = sent(form);
    if (!era.from) return fail(400, { message: "Choose the first day" });
    return attempt(async () => {
      await event.locals.femme.changeEra(Number(field(form, "id")), era);
      return { done: `${era.title} is saved` };
    });
  },
  delete: async (event) => {
    await requireUser(event);
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(async () => {
      await event.locals.femme.deleteEra(id);
      return { done: "The era is deleted" };
    });
  },
};
