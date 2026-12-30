import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
  const q = url.searchParams.get("q")?.trim().slice(0, 200) ?? "";
  const asked = url.searchParams.get("kind");
  const kind =
    asked === "artists" || asked === "albums" || asked === "tracks" || asked === "users"
      ? asked
      : null;
  if (!q) return { q, kind, found: null };

  const limit = kind ? 50 : 10;
  const [music, people] = await Promise.all([
    kind === "users" ? null : locals.femme.search(q, { kind: kind ?? undefined, limit }),
    kind === null || kind === "users" ? locals.femme.searchUsers(q, limit) : null,
  ]);
  return {
    q,
    kind,
    found: {
      artists: music?.artists ?? [],
      albums: music?.albums ?? [],
      tracks: music?.tracks ?? [],
      users: people?.users ?? [],
      similar: music?.similar ?? false,
    },
  };
};
