import { pageNumber } from "#lib/page.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
  const q = url.searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const page = pageNumber(url);
  const { genres } = await locals.femme.listGenres({ q, limit: 200, offset: (page - 1) * 200 });
  return { q, page, genres };
};
