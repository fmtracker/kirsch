import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, locals }) => ({
  genre: await locals.femme.getGenre(params.id),
});
