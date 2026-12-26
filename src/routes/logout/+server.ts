import { redirect } from "@sveltejs/kit";
import { endSession } from "#lib/server/session.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ locals, cookies }) => {
  // The cookie goes even when femme cannot be told.
  await locals.femme.logout().catch(() => {});
  endSession(cookies);
  redirect(303, "/");
};
