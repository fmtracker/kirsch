import { error } from "@sveltejs/kit";
import { artResponse, placeholder } from "#lib/server/art.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params, locals }) => {
  if (!/^[0-9a-f]{32}$/i.test(params.key)) error(404, "Nothing here");
  try {
    const response = await locals.femme.stream(
      `/v1/art/${params.own}/${params.key}`,
      AbortSignal.timeout(10_000),
    );
    return artResponse(
      {
        body: new Uint8Array(await response.arrayBuffer()),
        type: response.headers.get("content-type") ?? "image/jpeg",
        placeholder: false,
      },
      "public, max-age=86400",
    );
  } catch {
    return artResponse(placeholder, "no-store");
  }
};
