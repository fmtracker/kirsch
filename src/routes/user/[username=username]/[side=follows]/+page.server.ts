import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals }) => {
  const before = Number(url.searchParams.get("before"));
  return {
    side: params.side,
    people: await locals.femme.listFollows(params.username, params.side, {
      limit: 60,
      before: Number.isSafeInteger(before) && before > 0 ? before : undefined,
    }),
  };
};
