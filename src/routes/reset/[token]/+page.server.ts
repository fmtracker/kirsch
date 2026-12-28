import { fail, redirect } from "@sveltejs/kit";
import * as v from "valibot";
import { passwordRule } from "#lib/server/account.ts";
import { friendly } from "#lib/server/errors.ts";
import { FemmeError } from "#lib/server/femme/client.ts";
import { endSession } from "#lib/server/session.ts";
import type { Actions } from "./$types";

export const actions: Actions = {
  default: async ({ request, params, locals, cookies }) => {
    const form = await request.formData();
    // Passwords are taken as typed, spaces and all.
    const password = v.safeParse(passwordRule, form.get("new"));
    if (!password.success) return fail(400, { message: password.issues[0].message });
    if (form.get("again") !== password.output)
      return fail(400, { message: "The two passwords are not the same" });
    try {
      await locals.anonymous.resetPassword(params.token, password.output);
    } catch (error) {
      if (!(error instanceof FemmeError)) throw error;
      const message =
        error.status === 404
          ? "This link was used already or is too old. Ask an admin for a new one"
          : friendly(error);
      return fail(error.status, { message });
    }
    // Whoever was signed in here would be sent past the sign-in page.
    endSession(cookies);
    redirect(303, "/login?reset=1");
  },
};
