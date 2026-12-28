import { fail, redirect } from "@sveltejs/kit";
import * as v from "valibot";
import { countryOptions } from "#lib/countries.ts";
import { usernameRule } from "#lib/server/account.ts";
import { changedFields, changeRole, requireAdmin } from "#lib/server/admin.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import type { Femme } from "#lib/server/femme/client.ts";
import type { Role } from "#lib/server/femme/schemas.ts";
import type { Actions, PageServerLoad, RequestEvent } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireAdmin(event, "moderator");
  const person = await event.locals.femme.adminUser(event.params.username);
  const own = user.username.toLowerCase() === person.username.toLowerCase();
  return {
    person,
    own,
    /** Moderators cannot touch admins. */
    mayModerate: user.role === "owner" || person.role === null,
    countries: user.role === "owner" ? countryOptions() : [],
    now: Math.floor(Date.now() / 1000),
  };
};

/** An action with one request, which says what it did in the part `of` of the page. */
const act =
  (
    of: string,
    done: string,
    role: Role,
    work: (femme: Femme, username: string, form: FormData) => Promise<void>,
  ) =>
  async (event: RequestEvent) => {
    await requireAdmin(event, role);
    const form = await event.request.formData();
    return attempt(
      async () => {
        await work(event.locals.femme, event.params.username, form);
        return { of, done };
      },
      { of },
    );
  };

export const actions: Actions = {
  edit: async (event) => {
    await requireAdmin(event, "owner");
    const changes = changedFields(await event.request.formData());
    const { username } = changes;
    if (username !== undefined) {
      const parsed = v.safeParse(usernameRule, username);
      if (!parsed.success) return fail(400, { message: parsed.issues[0].message });
    }
    const failed = await attempt(async () => {
      await event.locals.femme.adminEditUser(event.params.username, changes);
    });
    if (failed) return failed;
    if (username !== undefined) redirect(303, `/admin/users/${username}`);
    return { saved: true };
  },
  avatar: act("moderate", "The avatar is removed", "moderator", (femme, username) =>
    femme.adminRemovePicture(username, "avatar"),
  ),
  banner: act("moderate", "The banner is removed", "moderator", (femme, username) =>
    femme.adminRemovePicture(username, "banner"),
  ),
  suspend: act("moderate", "The account is suspended", "moderator", (femme, username, form) =>
    femme.suspendUser(username, field(form, "reason")),
  ),
  unsuspend: act("moderate", "The suspension is lifted", "moderator", (femme, username) =>
    femme.unsuspendUser(username),
  ),
  signOut: act("access", "Signed out everywhere", "owner", (femme, username) =>
    femme.signOutUser(username),
  ),
  reset: async (event) => {
    await requireAdmin(event, "owner");
    return attempt(
      async () => {
        const { token, expires_at } = await event.locals.femme.makeReset(event.params.username);
        // Shown this once; femme keeps only its hash.
        return { of: "access", link: `${event.url.origin}/reset/${token}`, expires_at };
      },
      { of: "access" },
    );
  },
  role: changeRole,
  delete: async (event) => {
    await requireAdmin(event, "owner");
    const { username } = event.params;
    const typed = field(await event.request.formData(), "username");
    if (typed.toLowerCase() !== username.toLowerCase())
      return fail(400, { of: "delete", message: `Type ${username} to confirm` });
    const failed = await attempt(
      async () => {
        await event.locals.femme.adminDeleteUser(username);
      },
      { of: "delete" },
    );
    if (failed) return failed;
    redirect(303, "/admin/users");
  },
};
