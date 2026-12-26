import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, locals }) => {
  const asked = url.searchParams.get("kind");
  const kind = asked === "artists" || asked === "albums" ? asked : "tracks";
  const loves = await locals.femme.listLoves(params.username, kind, {
    limit: 50,
    before: url.searchParams.get("before") ?? undefined,
  });
  return { kind: kind as "artists" | "albums" | "tracks", items: loves.items, next: loves.next };
};
