/** Plays of each hour of the day from femme's `hour_of_day` buckets, which leave empty hours out. */
export function perNumber(
  buckets: { bucket: string | number; plays: number }[],
  first: number,
  length: number,
) {
  const counts = Array.from<number>({ length }).fill(0);
  for (const { bucket, plays } of buckets) counts[Number(bucket) - first] = plays;
  return counts;
}
