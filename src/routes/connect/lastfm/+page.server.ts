import { error, fail, redirect } from "@sveltejs/kit";
import { attempt } from "#lib/server/attempt.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

/** A desktop app sends a `token` to approve; a web app an address `cb` to send one to. */
type Asked =
  | { token: string }
  | { token?: never; callback: string; api_key: string; host: string; insecure: boolean };

function asked(url: URL): Asked {
  const token = url.searchParams.get("token");
  if (token) return { token };
  const callback = url.searchParams.get("cb");
  const api_key = url.searchParams.get("api_key");
  const to = callback && URL.canParse(callback) ? new URL(callback) : null;
  if (
    !callback ||
    !api_key ||
    !to ||
    (to.protocol !== "https:" && to.protocol !== "http:") ||
    to.username
  ) {
    error(400, "Start signing in from the app again");
  }
  return { callback, api_key, host: to.host, insecure: to.protocol === "http:" };
}

export const load: PageServerLoad = async (event) => {
  const request = asked(event.url);
  const user = await requireUser(event);
  return {
    username: user.username,
    web: request.token !== undefined ? null : { host: request.host, insecure: request.insecure },
  };
};

export const actions: Actions = {
  default: async (event) => {
    const request = asked(event.url);
    await requireUser(event);
    const form = await event.request.formData();
    const decision = form.get("decision");
    if (decision === "deny") return { decided: "deny" as const };
    if (decision !== "approve") return fail(400, { message: "Approve or deny" });
    if (request.token !== undefined) {
      return attempt(async () => {
        await event.locals.femme.approveLastfm({ token: request.token });
        return { decided: "approve" as const };
      });
    }
    const result = await attempt(() =>
      event.locals.femme.authorizeLastfmCallback({
        callback: request.callback,
        api_key: request.api_key,
      }),
    );
    if (!("redirect_to" in result)) return result;
    redirect(303, result.redirect_to, { external: true });
  },
};
