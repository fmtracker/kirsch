import { error, json } from "@sveltejs/kit";
import { fontNames } from "#lib/server/fonts.ts";
import type { RequestHandler } from "./$types";

/** The names to choose from. */
export const GET: RequestHandler = async () => {
  const names = await fontNames().catch(() => error(502, "Google Fonts does not answer"));
  return json(names, { headers: { "cache-control": "public, max-age=86400" } });
};
