import { error } from "@sveltejs/kit";
import { fontStyle } from "#lib/server/fonts.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params }) => {
  const css = await fontStyle(params.font).catch(() => error(502, "Google Fonts does not answer"));
  if (!css) error(404, "Nothing here");
  return new Response(css, {
    headers: {
      "content-type": "text/css; charset=utf-8",
      "cache-control": "public, max-age=86400",
    },
  });
};
