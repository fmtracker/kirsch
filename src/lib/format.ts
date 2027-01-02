let locale = () => "en";

/** Says where to find the reader's locale: the server has one per request, the browser only one. */
export function useLocale(source: () => string) {
  locale = source;
}

const formatters = new Map<string, Intl.NumberFormat>();

function inLocale(value: number, maximumFractionDigits: number) {
  const key = `${locale()} ${maximumFractionDigits}`;
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale(), { maximumFractionDigits });
    formatters.set(key, format);
  }
  return format.format(value);
}

/** A number the way the reader's locale writes it, "47,490" or "47.490". */
export const count = (value: number) => inLocale(value, 0);

/** With one digit after the point where there is one, "2.5". */
export const decimal = (value: number) => inLocale(value, 1);

/** The size of a file, "1 MB". */
export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${inLocale(bytes / 1024, 0)} KB`
    : `${inLocale(bytes / (1024 * 1024), 1)} MB`;

/** Five digits and more in little room, "11.9K". */
export const compactCount = (value: number) =>
  value < 10_000 ? count(value) : `${inLocale(value / 1000, 1)}K`;

export const plural = (value: number, one: string, many = `${one}s`) =>
  `${count(value)} ${value === 1 ? one : many}`;

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
const endings: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };

/** A place, "3rd". */
export const ordinal = (value: number) =>
  `${count(value)}${endings[ordinals.select(value)] ?? "th"}`;

/** A track's length, "3:45". */
export function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

type ListeningTime = {
  before: string;
  value: number | "Unknown";
  unit: string;
  note: string | null;
};

/**
 * Time spent listening. Plays without a known length add nothing, so with any of them this is only
 * a floor, and it says so.
 */
export function listeningTime(ms: number, unknownPlays: number, plays: number): ListeningTime {
  if (plays > 0 && unknownPlays >= plays) {
    return { before: "", value: "Unknown", unit: "", note: "No play has a known length" };
  }
  const hours = Math.floor(ms / 3_600_000);
  // A no-break space keeps the unit on its number's line.
  const amount =
    hours > 0
      ? { value: hours, unit: "\u00a0h" }
      : { value: Math.floor(ms / 60_000), unit: "\u00a0min" };
  if (unknownPlays === 0) return { before: "", ...amount, note: null };
  const share = Math.max(1, Math.min(99, Math.round((unknownPlays / plays) * 100)));
  return { before: "at least ", ...amount, note: `Length unknown for ${share}% of plays` };
}

const zoned = new Map<string, Intl.DateTimeFormat>();

/** `Intl.DateTimeFormat` objects are slow to make and pages show hundreds of times. */
export function dateFormat(timeZone: string, options: Intl.DateTimeFormatOptions) {
  const key = `${timeZone} ${JSON.stringify(options)}`;
  let format = zoned.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat("en", { ...options, timeZone });
    zoned.set(key, format);
  }
  return format;
}

export const date = (seconds: number, timeZone: string) =>
  dateFormat(timeZone, { day: "numeric", month: "short", year: "numeric" }).format(seconds * 1000);

/** When a play happened, short: "just now", "12 min ago", then the date. */
export function playedAt(seconds: number, now: number, timeZone: string): string {
  const ago = now - seconds;
  if (ago >= -60 && ago < 60) return "just now";
  if (ago >= 60 && ago < 3600) return `${Math.floor(ago / 60)} min ago`;
  if (ago >= 3600 && ago < 86_400) return `${Math.floor(ago / 3600)} h ago`;
  const year = dateFormat(timeZone, { year: "numeric" });
  return dateFormat(timeZone, {
    day: "numeric",
    month: "short",
    ...(year.format(seconds * 1000) === year.format(now * 1000)
      ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
      : { year: "numeric" }),
  }).format(seconds * 1000);
}

/** A bucket of an activity chart, such as "2026-03-05" or "2026-03", as words. */
export function bucketLabel(bucket: string, size: "day" | "week" | "month"): string {
  const at = new Date(`${bucket}${size === "month" ? "-01" : ""}T00:00:00Z`);
  const text = dateFormat(
    "UTC",
    size === "month"
      ? { month: "short", year: "numeric" }
      : { day: "numeric", month: "short", year: "numeric" },
  ).format(at);
  return size === "week" ? `Week of ${text}` : text;
}
