/** How the places in top lists change. Every list starts with the most played. */

type Item = { id?: number | undefined; name: string; plays: number };
type Known = { id: number; name: string; plays: number };

const known = (items: readonly Item[]): Known[] =>
  items.flatMap(({ id, name, plays }) => (id === undefined ? [] : [{ id, name, plays }]));

export type Place = { month: number; rank: number; plays: number };
export type Line = { id: number; name: string; places: Place[] };

/** One line for each artist through its places, the most prominent artist first. */
export function rankLines(months: readonly (readonly Item[])[]): Line[] {
  const lines = new Map<number, Line>();
  let rows = 0;
  for (const [month, items] of months.entries()) {
    for (const [index, { id, name, plays }] of known(items).entries()) {
      const line = lines.get(id) ?? { id, name, places: [] };
      line.places.push({ month, rank: index + 1, plays });
      lines.set(id, line);
      rows = Math.max(rows, index + 1);
    }
  }
  const weight = (line: Line) => line.places.reduce((sum, { rank }) => sum + rows + 1 - rank, 0);
  return [...lines.values()].sort((a, b) => weight(b) - weight(a));
}

/** A rank is null when the list does not hold the artist. */
export type Move = { id: number; name: string; before: number | null; now: number | null };

/** Everyone in the first `rows` of either list, with the places in both. */
export function moves(before: readonly Item[], now: readonly Item[], rows: number): Move[] {
  const old = known(before);
  const current = known(now);
  const places = (items: Known[]) => new Map(items.map(({ id }, index) => [id, index + 1]));
  const oldPlaces = places(old);
  const newPlaces = places(current);
  const shown = new Map([...current.slice(0, rows), ...old.slice(0, rows)].map((a) => [a.id, a]));
  return [...shown.values()].map(({ id, name }) => ({
    id,
    name,
    before: oldPlaces.get(id) ?? null,
    now: newPlaces.get(id) ?? null,
  }));
}
