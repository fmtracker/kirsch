import { json } from "@sveltejs/kit";
import { rangeOf } from "#lib/period.ts";
import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

/** What the card over someone's name tells. */
const cardOf = async ({ femme, getUser }: App.Locals, username: string) => {
  const now = Math.floor(Date.now() / 1000);
  const user = await getUser();
  const own = user?.username.toLowerCase() === username.toLowerCase();
  const [{ about: _, ...profile }, artists, similarity] = await Promise.all([
    femme.getProfile(username),
    // The card is worth showing without these two.
    femme.top(username, "artists", { ...rangeOf("30d", now), limit: 3 }).catch(() => null),
    // femme tells nothing about the taste of who is private, not even to them.
    user && !own && !user.is_private ? femme.similarity(username).catch(() => null) : null,
  ]);
  return {
    ...profile,
    canFollow: user !== null && !own,
    artists: artists?.items.map((artist) => artist.name) ?? [],
    sharedTaste: similarity?.shared_taste ?? null,
  };
};
export type PersonCard = Awaited<ReturnType<typeof cardOf>>;

export const GET: RequestHandler = ({ params, locals }) =>
  answer(async () => json(await cardOf(locals, params.username)));
