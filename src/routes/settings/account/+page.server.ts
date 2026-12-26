import { fail, redirect } from "@sveltejs/kit";
import * as v from "valibot";
import { passwordRule } from "#lib/server/account.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import { endSession, requireUser } from "#lib/server/session.ts";
import type { Actions } from "./$types";

export const actions: Actions = {
  privacy: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    return attempt(async () => {
      await event.locals.femme.updateMe({ is_private: form.get("private") === "on" });
      return { saved: "privacy" };
    });
  },

  password: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    // Passwords are taken as typed, spaces and all.
    const current = v.safeParse(v.string(), form.get("current"));
    const next = v.safeParse(passwordRule, form.get("new"));
    if (!current.success || !next.success)
      return fail(400, { of: "password", message: "Passwords are 8 to 128 characters" });
    return attempt(
      async () => {
        await event.locals.femme.changePassword({
          current_password: current.output,
          new_password: next.output,
        });
        return { saved: "password" };
      },
      { of: "password" },
    );
  },

  delete: async (event) => {
    const user = await requireUser(event);
    const form = await event.request.formData();
    const password = form.get("password");
    if (field(form, "username") !== user.username) {
      return fail(400, { of: "delete", message: `Type ${user.username} to confirm` });
    }
    if (typeof password !== "string" || !password)
      return fail(400, { of: "delete", message: "Give your password" });
    const failed = await attempt(
      async () => {
        await event.locals.femme.deleteMe({ password });
      },
      { of: "delete" },
    );
    if (failed) return failed;
    endSession(event.cookies);
    redirect(303, "/");
  },
};
