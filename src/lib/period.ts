/** The spans statistics are shown over, and the buckets of their charts. */
export const periods = ["7d", "30d", "90d", "180d", "365d", "all"] as const;
export type Period = (typeof periods)[number];

export const periodNames: Record<Period, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
  "180d": "180 days",
  "365d": "Year",
  all: "All time",
};

export function parsePeriod(value: string | null, fallback: Period): Period {
  return periods.find((period) => period === value) ?? fallback;
}

const day = 86_400;
const days = (period: Exclude<Period, "all">) => Number.parseInt(period, 10);
/** A range that moves every second would never be answered from a cache. */
const hour = (seconds: number) => seconds - (seconds % 3600);

export function rangeOf(period: Period, now: number): { from?: number } {
  return period === "all" ? {} : { from: hour(now - days(period) * day) };
}

export function previousRange(period: Period, now: number): { from: number; to: number } | null {
  if (period === "all") return null;
  const to = hour(now - days(period) * day);
  return { from: to - days(period) * day, to };
}

export type BucketSize = "day" | "week" | "month";

export function bucketOf(period: Period): BucketSize {
  if (period === "7d" || period === "30d") return "day";
  return period === "90d" || period === "180d" ? "week" : "month";
}

export type Filled = {
  bucket: string;
  plays: number;
  listening_ms: number;
  unknown_duration_plays: number;
};

/** The calendar date of an instant in a time zone, as midnight UTC of that date. */
export function calendarDate(seconds: number, timeZone: string): Date {
  // en-CA writes dates as YYYY-MM-DD.
  const text = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(seconds * 1000);
  return new Date(`${text}T00:00:00Z`);
}

/**
 * femme leaves empty buckets out; this puts them back. It steps through calendar dates, never
 * through days of 86,400 seconds, so a clock change neither skips nor repeats one.
 */
export function fillBuckets(
  buckets: readonly {
    bucket: string | number;
    plays: number;
    listening_ms: number;
    unknown_duration_plays: number;
  }[],
  span: { from: number; to: number; timeZone: string; bucket: BucketSize },
): Filled[] {
  const known = new Map(buckets.map((entry) => [String(entry.bucket), entry]));
  const at = calendarDate(span.from, span.timeZone);
  const end = calendarDate(span.to, span.timeZone);
  if (span.bucket === "week") at.setUTCDate(at.getUTCDate() - ((at.getUTCDay() + 6) % 7));
  if (span.bucket === "month") at.setUTCDate(1);

  const filled: Filled[] = [];
  while (at <= end) {
    const label = at.toISOString().slice(0, span.bucket === "month" ? 7 : 10);
    const found = known.get(label);
    filled.push({
      bucket: label,
      plays: found?.plays ?? 0,
      listening_ms: found?.listening_ms ?? 0,
      unknown_duration_plays: found?.unknown_duration_plays ?? 0,
    });
    if (span.bucket === "month") at.setUTCMonth(at.getUTCMonth() + 1);
    else at.setUTCDate(at.getUTCDate() + (span.bucket === "week" ? 7 : 1));
  }
  return filled;
}

/** How far the clock of a time zone is ahead of UTC at an instant, in seconds. */
function offsetAt(seconds: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(seconds * 1000);
  const of = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)!.value);
  const wall = Date.UTC(
    of("year"),
    of("month") - 1,
    of("day"),
    of("hour"),
    of("minute"),
    of("second"),
  );
  return wall / 1000 - seconds;
}

/**
 * The instant a clock in the time zone shows "2026-03-29" or "2026-03-29 14:05", in Unix seconds,
 * or null when that is not a date.
 */
export function instantOf(text: string, timeZone: string): number | null {
  const match = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?$/.exec(text);
  if (!match) return null;
  const wall = Date.parse(`${match[1]}T${match[2] ?? "00:00"}:00Z`) / 1000;
  if (Number.isNaN(wall)) return null;
  // The offset at the guess may differ from the one at the answer, around a clock change.
  const guess = wall - offsetAt(wall, timeZone);
  return wall - offsetAt(guess, timeZone);
}

/** The last calendar months up to the running one, oldest first; `to` is where the next begins. */
export function lastMonths(amount: number, now: number, timeZone: string) {
  const at = calendarDate(now, timeZone);
  at.setUTCDate(1);
  at.setUTCMonth(at.getUTCMonth() - amount + 1);
  return Array.from({ length: amount }, () => {
    const from = at.toISOString().slice(0, 10);
    at.setUTCMonth(at.getUTCMonth() + 1);
    const to = at.toISOString().slice(0, 10);
    return {
      month: from.slice(0, 7),
      from: instantOf(from, timeZone)!,
      to: instantOf(to, timeZone)!,
    };
  });
}

/** Today's date in each earlier year back to `since`, the latest first; no 29 February in most. */
export function sameDays(now: number, since: number, timeZone: string) {
  const today = calendarDate(now, timeZone).toISOString().slice(0, 10);
  const year = Number(today.slice(0, 4));
  const first = calendarDate(since, timeZone).getUTCFullYear();
  return Array.from({ length: Math.max(0, year - first) }, (_, index) => index + 1).flatMap(
    (years) => {
      const date = `${year - years}${today.slice(4)}`;
      const next = nextDay(date);
      // A date that does not exist reads as 1 March, whose next day is the 2nd.
      if (today.endsWith("-02-29") && !next.endsWith("-03-01")) return [];
      const from = instantOf(date, timeZone)!;
      const to = instantOf(next, timeZone)!;
      return to > since ? [{ years, date, from, to }] : [];
    },
  );
}

/** The date after "2026-03-29". */
export function nextDay(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + day * 1000).toISOString().slice(0, 10);
}
