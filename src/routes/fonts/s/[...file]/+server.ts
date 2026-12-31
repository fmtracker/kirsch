import { error } from "@sveltejs/kit";
import { fontFile } from "#lib/server/fonts.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params }) => {
  const file = await fontFile(params.file).catch(() => error(502, "Google Fonts does not answer"));
  if (!file) error(404, "Nothing here");
  return new Response(file.body, {
    // Another version of a font has another address.
    headers: {
      "content-type": "font/woff2",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
};
