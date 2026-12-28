import { fail } from "@sveltejs/kit";
import { changedFields, requireAdmin } from "#lib/server/admin.ts";
import { attempt } from "#lib/server/attempt.ts";
import type { Actions, PageServerLoad } from "./$types";
import { labelOf } from "./labels.ts";

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "owner");
  return { settings: (await event.locals.femme.adminSettings()).items };
};

export const actions: Actions = {
  default: async (event) => {
    await requireAdmin(event, "owner");
    const { femme } = event.locals;
    const sent = changedFields(await event.request.formData());
    const result = await attempt(async () => {
      const { items } = await femme.adminSettings();
      const changes: Parameters<typeof femme.changeSettings>[0] = {};
      for (const setting of items) {
        const text = sent[setting.key];
        if (text === undefined) continue;
        // Not a number would reach femme as null, which means the default.
        if (setting.type === "number" && !/^\d{1,15}$/.test(text))
          return { bad: labelOf(setting.key).name };
        const value =
          setting.type === "switch"
            ? text === "on"
            : setting.type === "number"
              ? Number(text)
              : text;
        changes[setting.key] = value === setting.default ? null : value;
      }
      await femme.changeSettings(changes);
      return { bad: null };
    });
    if ("bad" in result && result.bad !== null)
      return fail(400, { message: `${result.bad} must be a whole number` });
    return result;
  },
};
