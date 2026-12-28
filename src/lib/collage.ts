/** Top albums as one square of covers, drawn in the browser. */
import { picture, sheet } from "./canvas.ts";

type Album = { id?: number | undefined; name: string; artist?: string | undefined };

const width = 1080;
const footer = 120;

/** Covers along one side: a full square of 3, 2 or 1, whatever the albums fill. */
export const sideOf = (albums: number) => Math.min(3, Math.floor(Math.sqrt(albums)));

export async function drawCollage(albums: Album[], title: string, address: string): Promise<Blob> {
  const side = sideOf(albums.length);
  const size = width / side;
  const shown = albums.slice(0, side * side);
  const [paper, ...covers] = await Promise.all([
    sheet(width, width + footer),
    ...shown.map(({ id }) => (id === undefined ? null : picture(`/art/albums/${id}?size=large`))),
  ]);
  const { draw, text, fitted, cover, finish } = paper;

  for (const [index, album] of shown.entries()) {
    const x = (index % side) * size;
    const y = Math.floor(index / side) * size;
    const image = covers[index];
    if (image) cover(image, x, y, size);
    const shadow = draw.createLinearGradient(0, y + size - 130, 0, y + size);
    shadow.addColorStop(0, "rgb(0 0 0 / 0)");
    shadow.addColorStop(1, "rgb(0 0 0 / 0.85)");
    draw.fillStyle = shadow;
    draw.fillRect(x, y + size - 130, size, 130);
    text(album.name, x + 16, y + size - 44, 24, "#ffffff", 700, size - 32);
    text(album.artist ?? "", x + 16, y + size - 16, 20, "#cfcfd3", 500, size - 32);
  }
  text(title, 32, width + 72, 32, "#ffffff", 500, 760);
  text(address, 850, width + 72, fitted(address, 14, 28, 500, 210), "#8d8d96", 500, 210);
  return finish();
}
