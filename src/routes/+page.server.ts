import { redirect } from "@sveltejs/kit";
import { chart } from "#lib/server/charts.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  if (await locals.getUser()) redirect(303, "/home");
  // The landing page stands without femme.
  const artists = await chart(locals.femme, "artists", 7, 10).catch(() => []);
  return { artists };
};
