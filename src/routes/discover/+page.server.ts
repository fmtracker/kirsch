import { requireUser } from "#lib/server/session.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { femme } = event.locals;
  const [artists, tracks, people] = await Promise.all([
    femme.recommendations("artists", 20),
    femme.recommendations("tracks", 20),
    user.is_private ? null : femme.neighbours(),
  ]);
  return { artists, tracks, people };
};
