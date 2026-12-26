import { json } from "@sveltejs/kit";
import * as v from "valibot";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

/** The playlists the visitor may change, with whether each has `track`. */
export const GET: RequestHandler = ({ url, locals }) =>
  answer(async () => {
    const track = Number(url.searchParams.get("track"));
    if (!Number.isSafeInteger(track) || track < 1) return refuse("No such track");
    const { items } = await locals.femme.myPlaylists(track);
    return json(items.map(({ id, title, has }) => ({ id, title, has })));
  });

export const POST: RequestHandler = ({ request, locals }) =>
  answer(async () => {
    const body = v.safeParse(
      v.object({ title: v.string() }),
      await request.json().catch(() => null),
    );
    if (!body.success) return refuse("A playlist needs a title");
    const { title } = body.output;
    return json(await locals.femme.createPlaylist({ title, description: "", is_private: false }), {
      status: 201,
    });
  });
