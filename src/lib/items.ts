/** One entry of a ranked list or a grid of covers. */
export type Ranked = {
  key: string | number;
  name: string;
  href?: string | undefined;
  sub?: string | undefined;
  subHref?: string | undefined;
  count: number;
  /** What the count is made of. */
  countHref?: string | undefined;
  art?: { kind: "albums" | "artists" | "tracks"; id: number } | undefined;
  /** The code of a country, for its flag. */
  country?: string | undefined;
};
