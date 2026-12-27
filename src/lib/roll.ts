import { cubicOut } from "svelte/easing";

/** How the digits of a number roll, and how the room for new ones opens. */
export const roll = { duration: 260, easing: cubicOut };

/** The blur of what is on the move, from 0 at rest to 1 at its strongest. */
export const blur = (strength: number) => `blur(${(0.12 * strength).toFixed(3)}em)`;

/** `digit` is -1 for what is not one. */
type Cell = { key: string; sign: string; digit: number };

/**
 * A written number in the pieces that move on their own. A digit is named by its place, so that the
 * ones roll to the ones also when the number gets longer.
 */
export function cellsOf(text: string, glyphs: string[]): Cell[] {
  // Every second part is a number, with its group and decimal marks.
  const parts = text.split(/(\p{Nd}+(?:[^\p{Nd}\p{L}]\p{Nd}+)*)/u);
  return parts.flatMap((part, index) => {
    if (index % 2 === 0) return part ? [{ key: `${index} ${part}`, sign: part, digit: -1 }] : [];
    // The last group has three digits in every locale, so fewer are a fraction.
    const whole = part.replace(/\P{Nd}\p{Nd}{1,2}$/u, "");
    let place = Array.from(whole.replace(/\P{Nd}/gu, "")).length;
    return Array.from(part, (sign) => {
      const digit = glyphs.indexOf(sign);
      return { key: digit < 0 ? `${index}:${place}${sign}` : `${index}:${--place}`, sign, digit };
    });
  });
}
