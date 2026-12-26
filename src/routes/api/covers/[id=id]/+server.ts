import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const PUT: RequestHandler = ({ params, request, locals }) =>
  answer(async () => {
    const image = new Uint8Array(await request.arrayBuffer());
    if (image.byteLength === 0) return refuse("Choose an image");
    if (image.byteLength > 1024 * 1024) return refuse("A cover is at most 1 MB", 413);
    await locals.femme.setCover(params.id, image);
    return new Response(null, { status: 204 });
  });

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.removeCover(params.id);
    return new Response(null, { status: 204 });
  });
