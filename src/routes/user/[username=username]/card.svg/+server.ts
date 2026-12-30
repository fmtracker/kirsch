import { cardOf } from "#lib/server/card-of.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params, locals }) => cardOf(locals, params.username, "svg");
