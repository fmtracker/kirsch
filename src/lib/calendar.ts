/** Dates of a calendar as "2026-12-26", which sorts as text. A time zone has no say in them. */

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const written = (date: Date) => date.toISOString().slice(0, 10);

/** The date a text starts with, or null when it has none that exists. */
export function dateIn(text: string): string | null {
  const date = /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
  if (!date) return null;
  const read = at(date);
  // Some browsers read 31 February as a day in March.
  return !Number.isNaN(read.getTime()) && written(read) === date ? date : null;
}

export function addDays(date: string, days: number): string {
  const moved = at(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return written(moved);
}

/** The same day some months on, or the last day of a month that is too short for it. */
export function addMonths(date: string, months: number): string {
  const moved = at(date);
  const day = moved.getUTCDate();
  moved.setUTCDate(1);
  moved.setUTCMonth(moved.getUTCMonth() + months + 1, 0);
  moved.setUTCDate(Math.min(day, moved.getUTCDate()));
  return written(moved);
}

/** How many days after Monday a date is. */
export const weekday = (date: string) => (at(date).getUTCDay() + 6) % 7;

/** The weeks that hold the month of a date, from Monday, with the days around it. */
export function weeksOf(date: string): string[][] {
  const month = date.slice(0, 7);
  const weeks: string[][] = [];
  let day = `${month}-01`;
  day = addDays(day, -weekday(day));
  do {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(day, index)));
    day = addDays(day, 7);
  } while (day.startsWith(month));
  return weeks;
}
