import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.removeMember(params.id, params.username);
    return new Response(null, { status: 204 });
  });
