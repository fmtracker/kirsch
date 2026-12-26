import { standingOut } from "./accent.ts";

export const pictures = {
  avatar: { width: 512, height: 512 },
  banner: { width: 1600, height: 400 },
};
export type PictureKind = keyof typeof pictures;

/** The colour that stands out in an image. */
export async function colorOf(source: Blob | string): Promise<string> {
  const blob = typeof source === "string" ? await (await fetch(source)).blob() : source;
  const image = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [96, 24];
  const draw = canvas.getContext("2d", { willReadFrequently: true });
  if (!draw) throw new Error("this browser cannot draw");
  draw.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return standingOut(draw.getImageData(0, 0, canvas.width, canvas.height).data);
}

/**
 * The middle of an image in the shape a profile shows, and no larger than needed. Drawing it anew
 * also leaves out what a camera writes into its files, such as the place.
 */
export async function fit(file: File, kind: PictureKind): Promise<Blob> {
  const image = await createImageBitmap(file);
  const { width, height } = pictures[kind];
  const scale = Math.max(width / image.width, height / image.height);
  // A small image stays small; the page scales it.
  const shrink = Math.min(1, 1 / scale);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * shrink));
  canvas.height = Math.max(1, Math.round(height * shrink));
  const draw = canvas.getContext("2d");
  if (!draw) throw new Error("this browser cannot draw");
  draw.imageSmoothingQuality = "high";
  const [w, h] = [width / scale, height / scale];
  draw.drawImage(
    image,
    (image.width - w) / 2,
    (image.height - h) / 2,
    w,
    h,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  image.close();
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  let blob = await encode("image/webp");
  // A browser that cannot write WebP gives a PNG, which is large for a photo.
  if (blob?.type !== "image/webp" && blob && blob.size > 1024 * 1024)
    blob = await encode("image/jpeg");
  if (!blob) throw new Error("no picture");
  return blob;
}
