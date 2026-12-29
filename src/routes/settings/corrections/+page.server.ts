import { fail } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

const kinds = ["artists", "albums", "tracks"] as const;

export const load: PageServerLoad = async (event) => {
  await requireUser(event);
  const asked = event.url.searchParams;
  const { corrections } = await event.locals.femme.listCorrections();
  return {
    corrections,
    // "Always correct this name" opens the form filled in.
    start: {
      kind: kinds.find((kind) => kind === asked.get("kind")) ?? "artists",
      artist: asked.get("artist") ?? "",
      title: asked.get("title") ?? "",
    },
  };
};

export const actions: Actions = {
  add: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const kind = kinds.find((value) => value === field(form, "kind"));
    const values = {
      from_artist: field(form, "from_artist"),
      from_title: field(form, "from_title"),
      to_artist: field(form, "to_artist"),
      to_title: field(form, "to_title"),
    };
    const titled = kind !== "artists";
    if (
      !kind ||
      !values.from_artist ||
      !values.to_artist ||
      (titled && (!values.from_title || !values.to_title))
    ) {
      return fail(400, { ...values, message: "Fill in both names" });
    }
    return attempt(async () => {
      await event.locals.femme.addCorrection({
        kind,
        from: { artist: values.from_artist, ...(titled && { title: values.from_title }) },
        to: { artist: values.to_artist, ...(titled && { title: values.to_title }) },
      });
      return { done: "Correction added" };
    }, values);
  },
  delete: async (event) => {
    await requireUser(event);
    const id = Number(field(await event.request.formData(), "id"));
    return attempt(async () => {
      await event.locals.femme.deleteCorrection(id);
      return { deleted: true };
    });
  },
};
