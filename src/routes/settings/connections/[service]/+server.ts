import { redirect } from "@sveltejs/kit";
import { FemmeError } from "#lib/server/femme/client.ts";
import { requireUser } from "#lib/server/session.ts";
import type { RequestHandler } from "./$types";

/** Where a service sends people back to, with a code or a refusal. */
export const GET: RequestHandler = async (event) => {
  await requireUser(event);
  const { service } = event.params;
  const code = event.url.searchParams.get("code");
  const state = event.url.searchParams.get("state");
  let result = "denied";
  if (code && state) {
    result = await event.locals.femme.finishConnection(service, { code, state }).then(
      () => "connected",
      (error: unknown) => {
        if (!(error instanceof FemmeError)) throw error;
        if (error.status === 403) return "refused";
        return error.status === 409 ? "stale" : "failed";
      },
    );
  }
  // Leaves the code out of the address and of the history.
  redirect(303, `/settings/connections?${new URLSearchParams({ service, result })}`);
};
