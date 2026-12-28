import { error, fail, redirect } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { FemmeError } from "#lib/server/femme/client.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

/** What femme's `/oauth/authorize` checked and sent the browser here with. */
function asked(url: URL) {
  const client_id = url.searchParams.get("client_id");
  const redirect_uri = url.searchParams.get("redirect_uri");
  const code_challenge = url.searchParams.get("code_challenge");
  if (!client_id || !redirect_uri || !code_challenge)
    error(400, "Start signing in from the app again");
  return {
    client_id,
    redirect_uri,
    code_challenge,
    scope: url.searchParams.get("scope") ?? "",
    state: url.searchParams.get("state") ?? undefined,
  };
}

export const load: PageServerLoad = async (event) => {
  const request = asked(event.url);
  const { name } = await event.locals.getSite();
  const app = await event.locals.femme.aboutApp(request.client_id).catch((cause: unknown) => {
    if (cause instanceof FemmeError && cause.status === 404)
      error(404, `This app is not registered with ${name}`);
    throw cause;
  });
  const user = await requireUser(event);
  // A scheme of an installed app has no host, so the whole address stands for it.
  const to = URL.canParse(request.redirect_uri) ? new URL(request.redirect_uri) : null;
  return {
    app,
    scope: request.scope,
    username: user.username,
    returnTo: to?.host || request.redirect_uri,
  };
};

export const actions: Actions = {
  default: async (event) => {
    const request = asked(event.url);
    await requireUser(event);
    const decision = field(await event.request.formData(), "decision");
    if (decision !== "approve" && decision !== "deny")
      return fail(400, { message: "Approve or deny" });
    const result = await attempt(() =>
      event.locals.femme.decideAuthorization({ ...request, approve: decision === "approve" }),
    );
    if (!("redirect_to" in result)) return result;
    // femme built this from an address the app registered.
    redirect(303, result.redirect_to, { external: true });
  },
};
