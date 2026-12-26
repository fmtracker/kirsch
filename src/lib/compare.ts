import type { TopItem } from "./server/femme/schemas.ts";

export type Shared = { id: number; name: string; plays: [number, number] };

/**
 * What two top artist lists have in common. An artist counts by its share of each one's plays, and
 * by the smaller of the two, so that a heavy listener does not decide the order alone.
 */
export function compare(left: TopItem[], right: TopItem[]) {
  const total = (items: TopItem[]) => items.reduce((sum, item) => sum + item.plays, 0);
  const totals = [total(left), total(right)] as const;
  const others = new Map(right.map((item) => [item.id, item]));
  const shared: Shared[] = left.flatMap((item) => {
    const other = others.get(item.id);
    return item.id !== undefined && other
      ? [{ id: item.id, name: item.name, plays: [item.plays, other.plays] }]
      : [];
  });
  const weight = ({ plays }: Shared) => Math.min(plays[0] / totals[0], plays[1] / totals[1]);
  shared.sort((a, b) => weight(b) - weight(a));
  const common = new Set(shared.map((artist) => artist.id));
  const rest = (items: TopItem[]) => items.filter((item) => !common.has(item.id ?? -1));
  return { shared, only: [rest(left), rest(right)] as [TopItem[], TopItem[]] };
}
