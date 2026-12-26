/** One entry of a ranked list or a grid of covers. */
export type Ranked = {
  key: string | number;
  name: string;
  href?: string | undefined;
  sub?: string | undefined;
  subHref?: string | undefined;
  count: number;
  art?: { kind: "albums" | "artists"; id: number } | undefined;
};
