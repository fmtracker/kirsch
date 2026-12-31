import { error } from "@sveltejs/kit";
import { artHeaders, artResponse, placeholder } from "#lib/server/art.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params, request, locals }) => {
  if (!/^[0-9a-f]{32}$/i.test(params.key)) error(404, "Nothing here");
  // Only until femme answers: a banner takes a slow phone longer than this.
  const late = new AbortController();
  const timer = setTimeout(() => late.abort(), 10_000);
  try {
    const { headers, body } = await locals.femme.stream(
      `/v1/art/${params.own}/${params.key}`,
      late.signal,
    );
    const type = headers.get("content-type") ?? "image/jpeg";
    const length = headers.get("content-length");
    // A new picture gets a new key. Unread, the body would keep the connection.
    const known = request.headers.get("if-none-match") === `"${params.key}"`;
    if (known) await body?.cancel();
    return new Response(known ? null : body, {
      headers: {
        ...artHeaders(type, "public, max-age=86400", params.key),
        ...(length && { "content-length": length }),
      },
    });
  } catch {
    return artResponse(placeholder, "no-store");
  } finally {
    clearTimeout(timer);
  }
};
