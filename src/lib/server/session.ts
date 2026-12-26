import { type Cookies, redirect, type RequestEvent } from "@sveltejs/kit";

export const sessionCookie = "fmt_session";
/** As long as femme keeps a session. */
const lifetime = 30 * 86_400;

export function startSession(cookies: Cookies, token: string) {
  // Lax, because apps send people to the approval pages from their own sites.
  cookies.set(sessionCookie, token, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: lifetime,
  });
}

export function endSession(cookies: Cookies) {
  cookies.delete(sessionCookie, { path: "/" });
}

/** `value` when it is a path on this site, otherwise `fallback`. */
export function safeNext(value: string | null, fallback = "/home"): string {
  if (!value?.startsWith("/")) return fallback;
  const base = "http://site.invalid";
  const url = new URL(value, base);
  // "/.//host" resolves to the path "//host", which a browser reads as another site.
  if (url.origin !== base || url.pathname.startsWith("//")) return fallback;
  return url.pathname + url.search + url.hash;
}

/** The signed-in user, or a detour through the sign-in page. */
export async function requireUser(event: Pick<RequestEvent, "locals" | "url">) {
  const user = await event.locals.getUser();
  if (user) return user;
  const next = event.url.pathname + event.url.search;
  redirect(303, `/login?${new URLSearchParams({ next })}`);
}
