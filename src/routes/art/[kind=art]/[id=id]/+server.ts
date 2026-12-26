import { art, artResponse, type Picture, placeholder } from "#lib/server/art.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params, url, locals }) => {
  const asked = url.searchParams.get("size");
  const size = asked === "small" || asked === "large" ? asked : "medium";

  async function load(): Promise<Picture> {
    const response = await locals.femme.stream(
      `/v1/art/${params.kind}/${params.id}?size=${size}`,
      AbortSignal.timeout(10_000),
    );
    if (response.headers.get("x-art-source") === "placeholder") {
      await response.body?.cancel();
      return placeholder;
    }
    return {
      body: new Uint8Array(await response.arrayBuffer()),
      type: response.headers.get("content-type") ?? "image/jpeg",
      placeholder: false,
    };
  }

  try {
    const picture = await art.get(`${params.kind}/${params.id}/${size}`, load);
    return artResponse(picture, `public, max-age=${picture.placeholder ? 300 : 86_400}`);
  } catch {
    // Never a broken image, and nothing to remember.
    return artResponse(placeholder, "no-store");
  }
};
