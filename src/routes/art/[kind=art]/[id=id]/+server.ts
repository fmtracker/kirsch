import { artOf, artResponse, placeholder } from "#lib/server/art.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params, url, locals }) => {
  const asked = url.searchParams.get("size");
  const size = asked === "small" || asked === "large" ? asked : "medium";
  try {
    const picture = await artOf(locals.femme, params.kind, params.id, size);
    return artResponse(picture, `public, max-age=${picture.placeholder ? 300 : 86_400}`);
  } catch {
    // Never a broken image, and nothing to remember.
    return artResponse(placeholder, "no-store");
  }
};
