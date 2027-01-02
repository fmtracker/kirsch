/** What the charts say beyond their order. */

type Entry = { id: number; plays: number; listeners: number };
/** `before` is the plays in as many days before these, or null when that is not known. */
type Compared<T> = T & { before: number | null };

/** `longer` is the chart of twice the days, so what it has more was played before. */
export function compared<T extends Entry>(now: readonly T[], longer: readonly T[]): Compared<T>[] {
  const plays = new Map(longer.map((item) => [item.id, item.plays]));
  return now.map((item) => {
    const both = plays.get(item.id);
    // The two are not asked for at the same moment, so the longer one can be a little behind.
    return { ...item, before: both === undefined ? null : Math.max(0, both - item.plays) };
  });
}

/** What gained the most plays, first. */
export function rising<T extends Entry>(items: readonly Compared<T>[], most: number) {
  return items
    .flatMap((item) => (item.before === null ? [] : [{ ...item, gain: item.plays - item.before }]))
    .filter(({ gain }) => gain > 0)
    .toSorted((a, b) => b.gain - a.gain)
    .slice(0, most);
}

/** What each of its listeners played the most. One listener alone says nothing about the music. */
export function replayed<T extends Entry>(items: readonly T[], most: number) {
  return items
    .filter(({ plays, listeners }) => listeners > 1 && plays > listeners)
    .map((item) => ({ ...item, each: item.plays / item.listeners }))
    .toSorted((a, b) => b.each - a.each)
    .slice(0, most);
}
