import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const PUT: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.love(params.kind, params.id);
    return new Response(null, { status: 204 });
  });

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.unlove(params.kind, params.id);
    return new Response(null, { status: 204 });
  });
