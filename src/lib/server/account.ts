/** Signing in and registering: one form, one set of checks. */
import { fail, redirect, type RequestEvent } from "@sveltejs/kit";
import * as v from "valibot";
import { friendly } from "./errors.ts";
import { FemmeError } from "./femme/client.ts";
import { safeNext, startSession } from "./session.ts";

const password = v.pipe(
  v.string(),
  v.check((value) => {
    const bytes = new TextEncoder().encode(value).byteLength;
    return bytes >= 8 && bytes <= 128;
  }, "Passwords are 8 to 128 characters"),
);
export const usernameRule = v.pipe(
  v.string(),
  v.regex(/^[A-Za-z0-9_-]{2,32}$/, "Usernames are 2 to 32 letters, numbers, _ or -"),
);
const credentials = v.object({ username: usernameRule, password });

export { password as passwordRule };

const messages: Record<number, string> = {
  401: "Wrong username or password",
  409: "That username is taken",
  429: "Too many attempts. Try again later",
};

export async function redirectSignedIn({ locals, url }: Pick<RequestEvent, "locals" | "url">) {
  if (await locals.getUser()) redirect(303, safeNext(url.searchParams.get("next")));
}

export async function signIn(event: RequestEvent, kind: "login" | "register", fallback: string) {
  const form = await event.request.formData();
  const typed = form.get("username");
  const username = typeof typed === "string" ? typed.trim() : "";
  const parsed = v.safeParse(credentials, { username, password: form.get("password") });
  if (!parsed.success) return fail(400, { username, message: parsed.issues[0].message });

  let session;
  try {
    session = await event.locals.femme[kind](parsed.output);
  } catch (error) {
    if (!(error instanceof FemmeError)) throw error;
    return fail(error.status, { username, message: messages[error.status] ?? friendly(error) });
  }
  startSession(event.cookies, session.token);
  redirect(303, safeNext(event.url.searchParams.get("next"), fallback));
}
