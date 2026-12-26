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

/** An empty black sheet and what draws on it. */
export async function sheet(width: number, height: number) {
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
    /** Text that does not fit ends in an ellipsis. */
    text: (
      value: string,
      x: number,
      y: number,
      size: number,
      color: string,
      weight = 500,
      max = width - x - 80,
    ) => {
      draw.font = `${weight} ${size}px ${family}`;
      draw.fillStyle = color;
      let shown = value;
      while (shown.length > 1 && draw.measureText(shown).width > max) {
        shown = `${shown.slice(0, -2).trimEnd()}…`;
      }
      draw.fillText(shown, x, y);
    },
    /** The middle of a picture as a square. */
    square: (image: HTMLImageElement, x: number, y: number, size: number) => {
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      // Some browsers give a drawing without a size of its own none at all.
      if (side === 0) return;
      const left = (image.naturalWidth - side) / 2;
      const top = (image.naturalHeight - side) / 2;
      draw.drawImage(image, left, top, side, side, x, y, size, size);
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
