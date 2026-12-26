import { json } from "@sveltejs/kit";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

/** Every play of one artist, album or track of the signed-in user, or every imported one. */
export const DELETE: RequestHandler = ({ url, locals }) =>
  answer(async () => {
    const [entry, ...rest] = url.searchParams;
    const [kind, value] = entry ?? [];
    if (rest.length > 0) return refuse("Nothing to delete");
    if (kind === "source" && value === "import") {
      return json(await locals.femme.deleteScrobbles({ source: "import" }));
    }
    const id = Number(value);
    if (kind !== "artist" && kind !== "album" && kind !== "track")
      return refuse("Nothing to delete");
    if (!Number.isSafeInteger(id) || id < 1) return refuse("Nothing to delete");
    return json(await locals.femme.deleteScrobbles({ [kind]: id }));
  });
