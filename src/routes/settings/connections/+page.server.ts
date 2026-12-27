import { fail, redirect } from "@sveltejs/kit";
import { attempt, field } from "#lib/server/attempt.ts";
import { FemmeError } from "#lib/server/femme/client.ts";
import { requireUser } from "#lib/server/session.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await requireUser(event);
  const { services } = await event.locals.femme.listConnections();
  return {
    services,
    back: {
      service: event.url.searchParams.get("service"),
      result: event.url.searchParams.get("result"),
    },
    now: Math.floor(Date.now() / 1000),
  };
};

export const actions: Actions = {
  connect: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    const service = field(form, "service");
    const result = await attempt(() =>
      event.locals.femme
        .startConnection(service, { client_id: field(form, "client_id") })
        .catch((error: unknown) => {
          if (error instanceof FemmeError && error.status === 503) return null;
          throw error;
        }),
    );
    if (!result) return fail(503, { busy: service });
    if (!("redirect_to" in result)) return result;
    // femme built this from the service's own address.
    redirect(303, result.redirect_to, { external: true });
  },
  save: async (event) => {
    await requireUser(event);
    const form = await event.request.formData();
    // Each field names the services it is for.
    const has = (name: string, service: string) => form.getAll(name).includes(service);
    return attempt(
      async () => {
        for (const service of form.getAll("service").map(String)) {
          await event.locals.femme.changeConnection(service, {
            shown: has("shown", service),
            ...(has("can_scrobble", service) ? { scrobbles: has("scrobbles", service) } : {}),
          });
        }
        return { saved: true };
      },
      { of: "save" },
    );
  },
  disconnect: async (event) => {
    await requireUser(event);
    const service = field(await event.request.formData(), "service");
    return attempt(async () => {
      await event.locals.femme.deleteConnection(service);
      return { disconnected: service };
    });
  },
};
