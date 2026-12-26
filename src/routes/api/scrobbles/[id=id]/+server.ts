import * as v from "valibot";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

const name = v.pipe(v.string(), v.maxLength(800));
const changes = v.pipe(
  v.strictObject({
    artist: v.exactOptional(name),
    title: v.exactOptional(name),
    album: v.exactOptional(name),
    album_artist: v.exactOptional(name),
  }),
  v.check((value) => Object.keys(value).length > 0),
);

export const PATCH: RequestHandler = ({ params, request, locals }) =>
  answer(async () => {
    const body = v.safeParse(changes, await request.json().catch(() => null));
    if (!body.success) return refuse("Nothing to change");
    await locals.femme.editScrobble(params.id, body.output);
    return new Response(null, { status: 204 });
  });

export const DELETE: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    await locals.femme.deleteScrobble(params.id);
    return new Response(null, { status: 204 });
  });
