import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.deleteShout(params.id);
    return new Response(null, { status: 204 });
  });
