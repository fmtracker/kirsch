import { readable, standingOut } from "./accent.ts";
import { reducedMotion } from "./aids.svelte.ts";
import { fileSize } from "./format.ts";
import type { NowPlaying } from "./server/femme/schemas.ts";

export const pictures = {
  avatar: { width: 512, height: 512 },
  banner: { width: 1600, height: 320 },
  background: { width: 1920, height: 1080 },
};
/** The shape of a banner, which is less wide on a phone. */
export const bannerShape = "aspect-16/5 sm:aspect-5/1";
export type PictureKind = keyof typeof pictures;

/**
 * Browsers that hide from trackers, such as LibreWolf, make up what a page reads from a drawing
 * until someone allows it. Asking in a click makes them show how.
 */
export function canReadPixels(): boolean {
  const draw = new OffscreenCanvas(4, 4).getContext("2d");
  if (!draw) return false;
  const color = [18, 52, 86, 255];
  draw.fillStyle = "rgb(18 52 86)";
  draw.fillRect(0, 0, 4, 4);
  // Some only add a little noise, which nobody sees in a picture.
  return draw.getImageData(0, 0, 4, 4).data.every((v, i) => Math.abs(v - color[i % 4]!) < 8);
}

/** The address of what shows for a play: its own cover, that of the album, or the artist. */
export const coverOf = (play: NowPlaying) =>
  play.cover?.replace(/^\/v1/, "") ??
  `/art/${play.album ? "albums" : "artists"}/${play.album?.id ?? play.artist.id}?size=small`;

/** The colour of the first image that has one to give. A placeholder is a drawing, which has none. */
export async function firstColorOf(sources: string[]): Promise<string | null> {
  for (const source of sources) {
    const color = await colorOf(source).catch(() => null);
    if (color) return color;
  }
  return null;
}

/** Gives a row the colour of the cover in it as `--tint`, once that has loaded. */
export function tinted(row: HTMLElement) {
  const cover = row.querySelector<HTMLImageElement>('img[src^="/art/"]');
  if (!cover) return;
  const read = async () => {
    const color = await colorOf(cover.currentSrc).catch(() => null);
    if (color) row.style.setProperty("--tint", readable(color));
  };
  if (cover.complete && cover.naturalWidth > 0) void read();
  cover.addEventListener("load", read);
  return () => cover.removeEventListener("load", read);
}

/** Saves a picture of the user, or removes it. Fails with what to tell them. */
export async function savePicture(kind: PictureKind, body: Blob | null): Promise<void> {
  // Without its colour a banner still works, and the profile keeps the site's own.
  const color = body && kind === "banner" ? await colorOf(body).catch(() => null) : null;
  const query = color ? `?${new URLSearchParams({ color })}` : "";
  const response = await fetch(`/api/me/${kind}${query}`, {
    method: body ? "PUT" : "DELETE",
    body,
  }).catch(() => {
    throw new Error("Could not reach the site");
  });
  if (response.ok) return;
  const answer: { message?: string } | null = await response.json().catch(() => null);
  throw new Error(answer?.message ?? "Something broke on our side");
}

/** The colour that stands out in an image. */
export async function colorOf(source: Blob | string): Promise<string> {
  if (!canReadPixels()) throw new Error("this browser hides pixels");
  const blob = typeof source === "string" ? await (await fetch(source)).blob() : source;
  const image = await createImageBitmap(blob);
  try {
    return colorIn(image, { x: 0, y: 0, width: image.width, height: image.height });
  } finally {
    image.close();
  }
}

/** The same for a part of one. Only where the browser shows pixels, see `canReadPixels`. */
export function colorIn(image: ImageBitmap, { x, y, width, height }: Crop): string {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [96, 24];
  const draw = canvas.getContext("2d", { willReadFrequently: true });
  if (!draw) throw new Error("this browser cannot draw");
  draw.drawImage(image, x, y, width, height, 0, 0, canvas.width, canvas.height);
  return standingOut(draw.getImageData(0, 0, canvas.width, canvas.height).data);
}

export type Crop = { x: number; y: number; width: number; height: number };

/** The part of an image in the shape a profile shows, as near to `middle` as the edges allow. */
export function cropAround(
  image: { width: number; height: number },
  kind: PictureKind,
  zoom: number,
  middle: { x: number; y: number },
): Crop {
  const shape = pictures[kind].width / pictures[kind].height;
  const width = Math.min(image.width, image.height * shape) / zoom;
  const height = width / shape;
  return {
    x: Math.max(0, Math.min(image.width - width, middle.x - width / 2)),
    y: Math.max(0, Math.min(image.height - height, middle.y - height / 2)),
    width,
    height,
  };
}

/**
 * A part of an image, no larger than needed. Drawing it anew also leaves out what a camera writes
 * into its files, such as the place.
 */
export async function fit(
  image: ImageBitmap,
  kind: PictureKind,
  crop: Crop,
  mostBytes: number,
): Promise<Blob> {
  const { width, height } = pictures[kind];
  // A small image stays small; the page scales it.
  const shrink = Math.min(1, crop.width / width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * shrink));
  canvas.height = Math.max(1, Math.round(height * shrink));
  const draw = canvas.getContext("2d");
  if (!draw) throw new Error("this browser cannot draw");
  draw.imageSmoothingQuality = "high";
  draw.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  let blob = await encode("image/webp");
  // A browser that cannot write WebP gives a PNG, which is large for a photo.
  if (blob?.type !== "image/webp" && blob && blob.size > mostBytes)
    blob = await encode("image/jpeg");
  if (!blob) throw new Error("no picture");
  return blob;
}

/**
 * What to do with a file someone chose: crop the `image`, or keep the file, as it moves and a crop
 * would stop it.
 */
export async function chosenPicture(
  file: File,
  most: number,
): Promise<{ image: ImageBitmap } | { moving: File } | { problem: string }> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) return { problem: "This is not an image your browser can read" };
  if (!isAnimated(new Uint8Array(await file.arrayBuffer()))) return { image };
  image.close();
  if (file.size <= most) return { moving: file };
  return {
    problem: `An animated picture is at most ${fileSize(most)}, and this one is ${fileSize(file.size)}`,
  };
}

/** Whether an image moves. A canvas would keep only one frame of it. */
export function isAnimated(file: Uint8Array): boolean {
  const text = new TextDecoder("latin1").decode(file);
  if (text.startsWith("GIF8")) {
    // What controls a frame stands before each one.
    // oxlint-disable-next-line no-control-regex -- These are bytes.
    return (text.match(/\x21\xf9\x04[^]{4}\x00[\x21\x2c]/g)?.length ?? 0) > 1;
  }
  // The byte before is another character here, as latin1 means Windows-1252 to browsers.
  if (text.startsWith("PNG", 1)) {
    const control = text.indexOf("acTL");
    return control > 0 && control < text.indexOf("IDAT");
  }
  return text.startsWith("RIFF") && text.startsWith("WEBPVP8X", 8) && (file[20]! & 2) !== 0;
}

/** Stops a moving image at a frame: for whoever asked for less motion, or `always`. */
export const still = (always = false) => {
  return (image: HTMLImageElement) => {
    if (!always && !reducedMotion.current) return;
    const stop = () => {
      if (image.src.startsWith("data:") || !canReadPixels()) return;
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      image.src = canvas.toDataURL("image/webp", 0.9);
    };
    if (image.complete && image.naturalWidth > 0) stop();
    image.addEventListener("load", stop);
    return () => image.removeEventListener("load", stop);
  };
};
