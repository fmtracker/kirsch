/** What the pages of the dashboard share. */
import { error, fail, redirect, type RequestEvent } from "@sveltejs/kit";
import { attempt, field } from "./attempt.ts";
import type { Role } from "./femme/schemas.ts";
import { requireUser } from "./session.ts";

/**
 * Who is signed in, when their role is enough: an owner may do all that a moderator may. For
 * everyone else there is no such page. femme checks each request again.
 */
export async function requireAdmin(event: Pick<RequestEvent, "locals" | "url">, role: Role) {
  const user = await requireUser(event);
  if (user.role !== "owner" && user.role !== role) error(404, "Nothing here");
  return user;
}

/** What a list is asked for by the address of its page. */
export function listQuery(url: URL) {
  const before = Number(url.searchParams.get("before"));
  return {
    q: url.searchParams.get("q")?.trim().slice(0, 200) || undefined,
    before: Number.isSafeInteger(before) && before > 0 ? before : undefined,
    limit: 50,
  };
}

/**
 * The fields someone changed. Beside each stands what was in it as `was:<name>`, so that a page
 * that was open for long does not undo what somebody else did.
 */
export function changedFields(form: FormData): Record<string, string> {
  const changes: Record<string, string> = {};
  // Forms send line breaks as \r\n.
  const read = (name: string) => field(form, name).replaceAll("\r\n", "\n");
  for (const name of form.keys()) {
    if (!name.startsWith("was:")) continue;
    const key = name.slice("was:".length);
    if (read(key) !== read(name)) changes[key] = read(key);
  }
  return changes;
}

/** Gives someone a role, or takes it away with `none`. */
export async function changeRole(event: RequestEvent) {
  const user = await requireAdmin(event, "owner");
  const form = await event.request.formData();
  const username = field(form, "username");
  const role = field(form, "role");
  if (!username || (role !== "owner" && role !== "moderator" && role !== "none"))
    return fail(400, { of: "role", message: "Choose a user and a role" });
  const result = await attempt(
    async () => {
      if (role === "none") await event.locals.femme.removeAdmin(username);
      else await event.locals.femme.setAdmin(username, role);
      return {
        of: "role",
        done:
          role === "none" ? `${username} has no role now` : `${username} is ${article[role]} now`,
      };
    },
    { of: "role" },
  );
  // Whoever changed their own role may not see this page any more.
  if (
    "done" in result &&
    role !== "owner" &&
    username.toLowerCase() === user.username.toLowerCase()
  )
    redirect(303, role === "moderator" ? "/admin" : "/home");
  return result;
}

const article = { owner: "an owner", moderator: "a moderator" };
