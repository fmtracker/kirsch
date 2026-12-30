import { json } from "@sveltejs/kit";
import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ url, locals }) =>
  answer(async () => {
    const q = url.searchParams.get("q")?.trim().slice(0, 200) ?? "";
    if (!q)
      return json({ artists: [], albums: [], tracks: [], similar: false, users: [], genres: [] });
    const [found, people, { genres }] = await Promise.all([
      locals.femme.search(q, { limit: 4 }),
      locals.femme.searchUsers(q, 4),
      locals.femme.listGenres({ q, limit: 3, offset: 0 }),
    ]);
    return json({
      artists: found.artists ?? [],
      albums: found.albums ?? [],
      tracks: found.tracks ?? [],
      similar: found.similar ?? false,
      users: people.users,
      genres,
    });
  });
