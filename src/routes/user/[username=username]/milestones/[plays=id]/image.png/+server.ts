import { milestoneImage } from "#lib/server/milestones.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params, url, locals }) =>
  milestoneImage(locals, params.username, params.plays, url.searchParams.has("small"));
