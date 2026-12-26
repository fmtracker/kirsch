import * as v from "valibot";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

const move = v.object({ position: v.pipe(v.number(), v.integer(), v.minValue(1)) });

export const PUT: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.addToPlaylist(params.id, params.track);
    return new Response(null, { status: 204 });
  });

export const PATCH: RequestHandler = ({ params, request, locals }) =>
  answer(async () => {
    const body = v.safeParse(move, await request.json().catch(() => null));
    if (!body.success) return refuse("No such place");
    await locals.femme.moveInPlaylist(params.id, params.track, body.output.position);
    return new Response(null, { status: 204 });
  });

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.removeFromPlaylist(params.id, params.track);
    return new Response(null, { status: 204 });
  });
