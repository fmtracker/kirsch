import { previewResponse } from "#lib/server/preview/preview.ts";
import { parseSpan } from "#lib/wrapped.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params, locals }) =>
  previewResponse(
    locals.anonymous,
    await locals.getSite(),
    params.username,
    // The route only matches what parses.
    parseSpan(params.span)!,
  );
