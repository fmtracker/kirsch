/** The colour of a profile. Colours are written `#rrggbb`. */
export const defaultAccent = "#58bfff";

/** Lightest background that text in the accent stands on. */
const surface = "#1d2023";

type Rgb = readonly [number, number, number];

export const isColor = (text: string) =>
  /^#[0-9a-f]{6}$/i.test(text) && !/^#(0{6}|f{6})$/i.test(text);

const parse = (color: string): Rgb => {
  const value = Number.parseInt(color.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
};
const write = (rgb: Rgb) =>
  `#${rgb.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

/** `share` of `color`, and the rest of `other`. */
export function mix(color: string, other: string, share: number): string {
  const [a, b] = [parse(color), parse(other)];
  const part = (i: 0 | 1 | 2) => a[i] * share + b[i] * (1 - share);
  return write([part(0), part(1), part(2)]);
}

function luminance(color: string): number {
  const [r, g, b] = parse(color).map((part) => {
    const value = part / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The colour, or as much lighter as text needs to be readable on this dark site. */
export function readable(color: string): string {
  const least = (luminance(surface) + 0.05) * 4.5 - 0.05;
  for (let share = 1; share > 0; share -= 0.02) {
    const lighter = mix(color, "#ffffff", share);
    if (luminance(lighter) >= least) return lighter;
  }
  return "#ffffff";
}

/** What replaces the site's colours inside a profile; null keeps them. */
export function accentStyle(color: string | null): string | undefined {
  if (color === null) return undefined;
  const accent = readable(color);
  return `--color-accent: ${accent}; --color-slate: ${mix(accent, "#000000", 0.22)}`;
}

/** The same for a colour that changes while the page is open. The class `living` fades it. */
export function livingStyle(color: string): string {
  const accent = readable(color);
  return `--living: ${accent}; --living-slate: ${mix(accent, "#000000", 0.22)}`;
}

/** Hue from 0 to 360, the others from 0 to 100. */
export type Hsv = { h: number; s: number; v: number };

export function toHsv(color: string): Hsv {
  const [r, g, b] = parse(color);
  const most = Math.max(r, g, b);
  const range = most - Math.min(r, g, b);
  let h = 0;
  if (range > 0) {
    if (most === r) h = ((g - b) / range + 6) % 6;
    else if (most === g) h = (b - r) / range + 2;
    else h = (r - g) / range + 4;
  }
  return {
    h: Math.round(h * 60),
    s: most === 0 ? 0 : Math.round((range / most) * 100),
    v: Math.round((most / 255) * 100),
  };
}

export function fromHsv({ h, s, v }: Hsv): string {
  const part = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v / 100) * 255 * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return write([part(5), part(3), part(1)]);
}

/**
 * The colour that stands out in an image, from its pixels as a canvas gives them. A picture without
 * colours gives a light grey.
 */
export function standingOut(pixels: ArrayLike<number>): string {
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  let seen = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3]! < 128) continue;
    seen += 1;
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
    // How far from grey it is. Squared, so that a small bright sign beats a large dull wall.
    const weight = ((Math.max(r, g, b) - Math.min(r, g, b)) / 255) ** 2;
    const bin = bins[Math.floor(toHsv(write([r, g, b])).h / 15) % 24]!;
    bin.weight += weight;
    bin.r += r * weight;
    bin.g += g * weight;
    bin.b += b * weight;
  }
  // A hue at the edge of two bins counts for both.
  const around = (i: number) => bins[(i + 23) % 24]!.weight + bins[(i + 1) % 24]!.weight;
  const best = bins
    .map((bin, i) => ({ bin, score: bin.weight + around(i) / 2 }))
    .reduce((a, b) => (b.score > a.score ? b : a)).bin;
  if (seen === 0 || best.weight / seen < 0.0005) return "#cfcfd3";
  const { h, s, v } = toHsv(
    write([best.r / best.weight, best.g / best.weight, best.b / best.weight]),
  );
  return fromHsv({ h, s, v: Math.max(v, 90) });
}
