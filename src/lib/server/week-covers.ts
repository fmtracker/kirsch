import { rangeOf } from "#lib/period.ts";
import type { Femme } from "./femme/client.ts";

/** Covers of the last week's top albums, for previews of a profile that takes its colour from them. */
export const weekCovers = (femme: Femme, username: string): Promise<string[]> =>
  femme.top(username, "albums", { ...rangeOf("7d", Math.floor(Date.now() / 1000)), limit: 3 }).then(
    ({ items }) => items.map(({ id }) => `/art/albums/${id}?size=small`),
    () => [],
  );
