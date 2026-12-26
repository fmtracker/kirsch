import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import { FEMME_API_URL } from "$app/env/private";
import { friendly } from "#lib/server/errors.ts";
import { createFemme, FemmeError } from "#lib/server/femme/client.ts";
import type { User } from "#lib/server/femme/schemas.ts";
import { readerLocale, withLocale } from "#lib/server/locale.ts";
import { endSession, sessionCookie } from "#lib/server/session.ts";

function knownTimeZone(name: string | undefined): string {
  if (!name) return "UTC";
  try {
    return new Intl.DateTimeFormat("en", { timeZone: name }).resolvedOptions().timeZone && name;
  } catch {
    return "UTC";
  }
}

/**
 * A health check reaches the container without the proxy's header, and the adapter then has no
 * address to give.
 */
function clientAddress(event: { getClientAddress: () => string }): string {
  try {
    return event.getClientAddress();
  } catch {
    return "0.0.0.0";
  }
}

export const handle: Handle = async ({ event, resolve }) => {
  const token = event.cookies.get(sessionCookie) ?? null;
  const visitor = { baseUrl: FEMME_API_URL, address: clientAddress(event) };
  const femme = createFemme({ ...visitor, token });
  event.locals.femme = femme;
  event.locals.anonymous = createFemme({ ...visitor, token: null });
  event.locals.timeZone = knownTimeZone(event.cookies.get("tz"));

  let user: Promise<User | null> | undefined;
  event.locals.getUser = () =>
    (user ??= token
      ? femme.getMe().catch((error: unknown) => {
          if (error instanceof FemmeError && error.status === 401) {
            endSession(event.cookies);
            return null;
          }
          throw error;
        })
      : Promise.resolve(null));

  const locale = readerLocale(event.request.headers.get("accept-language"));
  const response = await withLocale(locale, () =>
    resolve(event, { transformPageChunk: ({ html }) => html.replace("%numbers%", locale) }),
  );
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("x-content-type-options", "nosniff");
  if (token && !event.url.pathname.startsWith("/art/")) {
    response.headers.set("cache-control", "private, no-store");
  }
  return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
  if (kind !== "unknown") return;
  if (error instanceof FemmeError) {
    if (error.status === 404) return { status: 404, message: "Nothing here" };
    if (error.status === 429 || error.status === 502 || error.status === 503) {
      return { status: error.status, message: friendly(error) };
    }
  }
  console.error(`${event.request.method} ${event.url.pathname}:`, error);
  return { status: 500, message: "Something broke on our side" };
};
