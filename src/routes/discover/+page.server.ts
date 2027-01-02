import { chart } from "#lib/server/charts.ts";
import type { Femme } from "#lib/server/femme/client.ts";
import { requireUser } from "#lib/server/session.ts";
import { settled } from "#lib/server/settled.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  const user = await requireUser(event);
  const { femme } = event.locals;
  const [artists, tracks, people, popular] = await Promise.all([
    femme.recommendations("artists", 19),
    femme.recommendations("tracks", 16),
    user.is_private ? null : femme.neighbours(),
    // Only adds a number to some artists.
    chart(femme, "artists", 30, 100).catch(() => []),
  ]);
  const [first, ...others] = artists.items;
  const listeners = new Map(popular.map((artist) => [artist.id, artist.listeners]));
  return {
    status: artists.status,
    first: first ? await settled(closer(femme, first)) : null,
    artists: others.map((entry) => ({ ...entry, listeners: listeners.get(entry.item.id) ?? 0 })),
    tracks: tracks.items,
    people,
    favourites: people?.length ? settled(favourites(femme, people.slice(0, 6))) : null,
  };
};

type Recommendation = Awaited<ReturnType<Femme["recommendations"]>>["items"][number];
type Neighbours = Awaited<ReturnType<Femme["neighbours"]>>;

async function closer(femme: Femme, { item, because_genres }: Recommendation) {
  const [artist, tracks] = await Promise.all([
    femme.getArtist(item.id),
    femme.artistTop(item.id, "tracks", 5),
  ]);
  return { artist, tracks: tracks.items, because: because_genres };
}

/** What each of them plays most that the visitor never played. Two can have the same. */
async function favourites(femme: Femme, people: Neighbours) {
  const found = await Promise.all(
    people.map(async (person) => {
      const { suggestion } = await femme.shared(person.username);
      return suggestion && { ...suggestion, person };
    }),
  );
  return [...new Map(found.flatMap((track) => (track ? [[track.id, track]] : []))).values()];
}
