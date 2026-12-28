import { fileSize } from "#lib/format.ts";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const PUT: RequestHandler = ({ params, url, request, locals }) =>
  answer(async () => {
    const image = new Uint8Array(await request.arrayBuffer());
    if (image.byteLength === 0) return refuse("Choose an image");
    const { picture_bytes: most } = (await locals.getSite()).limits;
    if (image.byteLength > most) return refuse(`A picture is at most ${fileSize(most)}`, 413);
    await locals.femme.setPicture(params.picture, image);
    const color = url.searchParams.get("color");
    if (params.picture === "banner" && color) await locals.femme.updateMe({ banner_color: color });
    return new Response(null, { status: 204 });
  });

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.removePicture(params.picture);
    return new Response(null, { status: 204 });
  });
