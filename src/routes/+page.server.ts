import { redirect } from "@sveltejs/kit";
import { chart } from "#lib/server/charts.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  if (await locals.getUser()) redirect(303, "/home");
  // The landing page stands without femme.
  const [artists, popular] = await Promise.all([
    chart(locals.femme, "artists", 7, 9).catch(() => []),
    chart(locals.femme, "artists", 30, 50).catch(() => []),
  ]);
  const stars = popular
    .map(({ id, name }) => ({ id, name, order: Math.random() }))
    .toSorted((a, b) => a.order - b.order)
    .slice(0, 14)
    .map(({ id, name }) => ({ id, name }));
  // The chart goes by listeners, and the page shows plays.
  return { artists: artists.toSorted((a, b) => b.plays - a.plays), stars };
};
