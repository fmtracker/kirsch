import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import { FEMME_API_URL } from "$app/env/private";
import { accentStyle, defaultAccent } from "#lib/accent.ts";
import { readAids } from "#lib/aids.svelte.ts";
import { friendly } from "#lib/server/errors.ts";
import { compressed } from "#lib/server/compress.ts";
import { createFemme, FemmeError } from "#lib/server/femme/client.ts";
import type { User } from "#lib/server/femme/schemas.ts";
import { readerLocale, withLocale } from "#lib/server/locale.ts";
import { endSession, sessionCookie } from "#lib/server/session.ts";
import { keepSite } from "#lib/server/site.ts";

// One for the whole process, so not under a visitor's address. Slow counts as not answering.
const site = createFemme({
  baseUrl: FEMME_API_URL,
  token: null,
  address: "0.0.0.0",
  timeout: 2000,
});
const getSite = keepSite(() => site.getSite());

/** Checking a name takes longer than the rest of a request for a picture. */
const zones = new Set<string>();

function knownTimeZone(name: string | undefined): string {
  if (!name) return "UTC";
  if (zones.has(name)) return name;
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
  } catch {
    return "UTC";
  }
  // Any mix of capitals is valid, and must not fill the memory.
  if (zones.size < 1000) zones.add(name);
  return name;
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
  const femme = createFemme({ ...visitor, token, signal: event.request.signal });
  event.locals.femme = femme;
  event.locals.anonymous = createFemme({ ...visitor, token: null });
  event.locals.timeZone = knownTimeZone(event.cookies.get("tz"));
  event.locals.getSite = getSite;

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
    resolve(event, {
      // The letters of every page, which the browser would only find out about from the stylesheet.
      preload: (file) =>
        file.type === "js" ||
        file.type === "css" ||
        (file.type === "font" && file.filename.endsWith("/manrope-latin-wght-normal.woff2")),
      transformPageChunk: async ({ html }) => {
        const { accent } = await getSite();
        return html
          .replace("%numbers%", locale)
          .replace("%aids%", readAids(event.cookies.get("aids")).join(" "))
          .replace("%accent%", accentStyle(accent === defaultAccent ? null : accent) ?? "");
      },
    }),
  );
  // Whoever has the address of such a page can set the password.
  const secret = event.url.pathname.startsWith("/reset/");
  // No other site gets the secret. With `no-referrer` a form sent before the scripts are here would
  // have no origin, and be refused.
  response.headers.set(
    "referrer-policy",
    secret ? "same-origin" : "strict-origin-when-cross-origin",
  );
  response.headers.set("x-content-type-options", "nosniff");
  if (secret) response.headers.set("x-robots-tag", "noindex");
  if (secret || (token && !/^\/(art|fonts)\//.test(event.url.pathname))) {
    response.headers.set("cache-control", "private, no-store");
  }
  // How small a page becomes can tell of the secret in it.
  return secret ? response : compressed(event.request, response);
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
  if (kind !== "unknown") return;
  if (error instanceof FemmeError) {
    if (error.status === 404) return { status: 404, message: "Nothing here" };
    if (error.status === 429 || error.status === 502 || error.status === 503) {
      return { status: error.status, message: friendly(error) };
    }
  }
  // The rest of that address is a secret.
  const path = event.url.pathname.replace(/^\/reset\/.*/, "/reset/…");
  console.error(`${event.request.method} ${path}:`, error);
  return { status: 500, message: "Something broke on our side" };
};
