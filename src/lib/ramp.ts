/**
 * Where a value lies on a colour ramp from 1 to `most`, 0 to 1. The scale is logarithmic: a few
 * countries hold most plays, and on an even scale all others would look the same.
 */
export function rampPosition(value: number, most: number): number {
  return most <= 1 ? 1 : Math.log(value) / Math.log(most);
}

/** The values to write under the ramp: 1, the powers of ten that have room, and the most. */
export function rampTicks(most: number): number[] {
  const ticks: number[] = [];
  for (let value = 1; value * 3 < most; value *= 10) ticks.push(value);
  return [...ticks, most];
}
