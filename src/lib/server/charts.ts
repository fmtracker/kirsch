import type { Femme, Item } from "./femme/client.ts";

type Chart = Awaited<ReturnType<Femme["chart"]>>["items"];

const lifetime = 10 * 60_000;
const cache = new Map<string, { at: number; items: Promise<Chart> }>();

/** Charts are the same for everyone, so they are asked for once in ten minutes. */
export function chart(
  femme: Femme,
  kind: Item,
  days: number,
  limit: number,
  offset = 0,
): Promise<Chart> {
  const key = `${kind} ${days} ${limit} ${offset}`;
  const known = cache.get(key);
  if (known && Date.now() - known.at < lifetime) return known.items;
  // Pages past the end are asked for by hand, and must not fill the memory.
  if (cache.size >= 500) cache.clear();
  const items = femme.chart(kind, { days, limit, offset }).then(
    (answer) => answer.items,
    (error: unknown) => {
      cache.delete(key);
      throw error;
    },
  );
  cache.set(key, { at: Date.now(), items });
  return items;
}
