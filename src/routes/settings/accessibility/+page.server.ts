import { type Aid, aids, readAids } from "#lib/aids.svelte.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ cookies }) => {
  const on = readAids(cookies.get("aids"));
  return {
    aids: Object.fromEntries(aids.map(({ value }) => [value, on.includes(value)])) as Record<
      Aid,
      boolean
    >,
  };
};

export const actions: Actions = {
  default: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const on = aids.map(({ value }) => value).filter((value) => form.has(value));
    event.cookies.set("aids", on.join(" "), { path: "/", sameSite: "lax", maxAge: 31_536_000 });
  },
};
