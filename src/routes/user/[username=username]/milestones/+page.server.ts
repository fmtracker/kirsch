import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => {
  const { items, next } = await locals.femme.milestones(params.username);
  return { milestones: items, next };
};
