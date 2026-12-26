import { previewResponse } from "#lib/server/preview/preview.ts";
import { parseSpan } from "#lib/wrapped.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params, locals }) =>
  // The route only matches what parses.
  previewResponse(locals.anonymous, params.username, parseSpan(params.span)!);
