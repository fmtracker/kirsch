/** How often a genre was played. */
type Genre = { name: string; plays: number };

const most = 6;
const samples = 144;

/** A number that is always the same for a name, and looks like chance. */
function hash(name: string): number {
  let value = 2_166_136_261;
  for (const letter of name) value = Math.imul(value ^ letter.codePointAt(0)!, 16_777_619);
  value = Math.imul(value ^ (value >>> 15), 2_246_822_519);
  return (value ^ (value >>> 13)) >>> 0;
}

/** The hours as a smooth curve from 0 to 1 around the clock, where midnight follows 23:00. */
function curveOf(hours: readonly number[]): number[] {
  const curve = Array.from({ length: samples }, (_, i) => {
    const at = (i / samples) * 24;
    return hours.reduce((sum, plays, hour) => {
      const apart = Math.abs(at - hour);
      return sum + plays * Math.exp(-((Math.min(apart, 24 - apart) / 1.5) ** 2));
    }, 0);
  });
  const top = Math.max(...curve);
  return curve.map((value) => value / top);
}

/**
 * A drawing of what someone plays and when, as an SVG. Each genre is a layer, the most played one
 * outermost, whose name decides its colour and petals. All layers reach furthest at the hours with
 * the most plays, with midnight at the top. Null when there is nothing to draw.
 */
export function emblem(
  genres: readonly Genre[],
  hours: readonly number[],
  shape: "square" | "wide" = "square",
): string | null {
  const shown = genres.slice(0, most);
  const total = shown.reduce((sum, { plays }) => sum + plays, 0);
  if (total === 0 || !hours.some((plays) => plays > 0)) return null;
  const curve = curveOf(hours);
  let left = total;
  const layers = shown.map(({ name, plays }) => {
    const seed = hash(name);
    const petals = 3 + (seed % 7);
    const depth = 0.1 + ((seed >>> 4) % 8) / 50;
    const turn = ((seed >>> 8) % 360) * (Math.PI / 180);
    const hue = (seed >>> 17) % 360;
    // The area that is left follows the plays that are left.
    const reach = 94 * Math.sqrt(left / total);
    left -= plays;
    const outline = (scale: number) =>
      `M${curve
        .map((value, i) => {
          const angle = (i / samples) * 2 * Math.PI;
          const wave = (1 + depth * Math.cos(petals * angle + turn)) / (1 + depth);
          const radius = reach * scale * (0.6 + 0.4 * value) * wave;
          return `${(radius * Math.sin(angle)).toFixed(1)} ${(-radius * Math.cos(angle)).toFixed(1)}`;
        })
        .join("L")}Z`;
    const lines = [0.94, 0.88, 0.82].map((scale) => outline(scale)).join("");
    return (
      `<path d="${outline(1)}" fill="hsl(${hue} 62% 48%)"/>` +
      `<path d="${lines}" fill="none" stroke="hsl(${hue} 90% 82%)" stroke-opacity=".45" stroke-width=".7"/>`
    );
  });
  // A banner shows the middle of it, across its width.
  const [box, width, height] =
    shape === "wide" ? ["-100 -20 200 40", 1600, 320] : ["-100 -100 200 200", 512, 512];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${width}" height="${height}" stroke-linejoin="round">` +
    `<rect x="-100" y="-100" width="200" height="200" fill="#0b0c0d"/>${layers.join("")}</svg>`
  );
}

export const asImage = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** The drawing as a picture that femme takes. */
export async function paint(svg: string): Promise<Blob> {
  const image = new Image();
  image.src = asImage(svg);
  await image.decode();
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
  canvas.getContext("2d")?.drawImage(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no picture");
  return blob;
}
