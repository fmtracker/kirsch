import { fileSize } from "#lib/format.ts";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const PUT: RequestHandler = ({ params, request, locals }) =>
  answer(async () => {
    const image = new Uint8Array(await request.arrayBuffer());
    if (image.byteLength === 0) return refuse("Choose an image");
    const { picture_bytes: most } = (await locals.getSite()).limits;
    if (image.byteLength > most) return refuse(`A picture is at most ${fileSize(most)}`, 413);
    await locals.femme.setEraBanner(Number(params.id), image);
    return new Response(null, { status: 204 });
  });

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.removeEraBanner(Number(params.id));
    return new Response(null, { status: 204 });
  });
