import { previewResponse } from "#lib/server/preview/preview.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params, locals }) =>
  previewResponse(locals.anonymous, params.username, null);
