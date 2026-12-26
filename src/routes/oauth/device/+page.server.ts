import { fail } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { friendly } from "#lib/server/errors.ts";
import { FemmeError } from "#lib/server/femme/client.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const code = event.url.searchParams.get("user_code")?.trim().slice(0, 20) ?? "";
  if (!code) return { username: user.username, code, request: null, problem: null };
  // Looking a code up never approves it.
  try {
    const request = await event.locals.femme.showDevice(code);
    return { username: user.username, code, request, problem: null };
  } catch (cause) {
    if (!(cause instanceof FemmeError)) throw cause;
    const problem =
      cause.status === 404
        ? "That code is wrong or has expired. Check it, or get a new one from the app."
        : friendly(cause);
    return { username: user.username, code, request: null, problem };
  }
};

export const actions: Actions = {
  default: async (event) => {
    await requireUser(event);
    const code = event.url.searchParams.get("user_code")?.trim() ?? "";
    const decision = field(await event.request.formData(), "decision");
    if (!code || (decision !== "approve" && decision !== "deny"))
      return fail(400, { message: "Approve or deny" });
    return attempt(async () => {
      await event.locals.femme.decideDevice({ user_code: code, approve: decision === "approve" });
      return { decided: decision };
    });
  },
};
