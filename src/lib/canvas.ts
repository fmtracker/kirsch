/** Pictures drawn in the browser, for people to keep and share. */
const family = '"Manrope Variable", sans-serif';

/** A missing picture leaves a gap rather than no drawing. */
export async function picture(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = src;
  return image.decode().then(
    () => image,
    () => null,
  );
}

export type Drawable = HTMLImageElement | ImageBitmap;

export type Sheet = {
  draw: CanvasRenderingContext2D;
  /** Text that does not fit ends in an ellipsis. */
  text: (
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight?: number,
    max?: number,
  ) => void;
  /** The size at which text fits, from `least` to `most`. */
  fitted: (value: string, least: number, most: number, weight: number, max: number) => number;
  /** The middle of a picture, as large as fills the place; a square without a height. */
  cover: (image: Drawable, x: number, y: number, width: number, height?: number) => void;
  finish: () => Promise<Blob>;
};

/** An empty black sheet and what draws on it. */
export async function sheet(width: number, height: number): Promise<Sheet> {
  await Promise.all(
    [300, 500, 700].map((weight) => document.fonts.load(`${weight} 40px ${family}`)),
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const draw = canvas.getContext("2d");
  if (!draw) throw new Error("this browser cannot draw");
  draw.fillStyle = "#000000";
  draw.fillRect(0, 0, width, height);

  return {
    draw,
    text: (value, x, y, size, color, weight = 500, max = width - x - 80) => {
      draw.font = `${weight} ${size}px ${family}`;
      draw.fillStyle = color;
      let shown = value;
      while (shown.length > 1 && draw.measureText(shown).width > max) {
        shown = `${shown.slice(0, -2).trimEnd()}…`;
      }
      draw.fillText(shown, x, y);
    },
    fitted: (value, least, most, weight, max) => {
      draw.font = `${weight} ${most}px ${family}`;
      const fits = Math.floor((most * max) / draw.measureText(value).width);
      return Math.max(least, Math.min(most, fits));
    },
    cover: (image, x, y, across, down = across) => {
      // Some browsers give a drawing without a size of its own none at all.
      if (image.width === 0 || image.height === 0) return;
      const scale = Math.max(across / image.width, down / image.height);
      const [w, h] = [across / scale, down / scale];
      const [left, top] = [(image.width - w) / 2, (image.height - h) / 2];
      draw.drawImage(image, left, top, w, h, x, y, across, down);
    },
    finish: () =>
      new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("no picture"))),
          "image/png",
        );
      }),
  };
}

export function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
