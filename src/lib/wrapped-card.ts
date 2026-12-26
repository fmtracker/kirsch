/** The summary of a Wrapped as a 1080 × 1920 picture, drawn in the browser. */
import { count } from "./format.ts";
import type { Entry, Slide } from "./wrapped.ts";

type Card = { username: string; name: string; running: boolean; slides: Slide[] };

const width = 1080;
const height = 1920;
const edge = 80;
const family = '"Manrope Variable", sans-serif';

/** A missing picture leaves a gap rather than no card. */
async function picture(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = src;
  return image.decode().then(
    () => image,
    () => null,
  );
}

function find<Kind extends Slide["kind"]>(slides: Slide[], kind: Kind) {
  return slides.find((slide): slide is Extract<Slide, { kind: Kind }> => slide.kind === kind);
}

export async function drawCard({ username, name, running, slides }: Card): Promise<Blob> {
  const artist = find(slides, "artist")?.artist;
  const artists = find(slides, "artists")?.entries ?? (artist ? [artist] : []);
  const tracks = find(slides, "tracks")?.entries ?? [];
  const genre = find(slides, "genres")?.entries[0];
  const plays = find(slides, "plays")?.plays ?? 0;

  await Promise.all(
    [300, 500, 700].map((weight) => document.fonts.load(`${weight} 40px ${family}`)),
  );
  const face = artist?.id == null ? null : await picture(`/art/artists/${artist.id}?size=large`);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const draw = canvas.getContext("2d");
  if (!draw) throw new Error("this browser cannot draw");

  draw.fillStyle = "#000000";
  draw.fillRect(0, 0, width, height);
  const glow = draw.createRadialGradient(width / 2, 500, 0, width / 2, 500, 1100);
  glow.addColorStop(0, "#13283a");
  glow.addColorStop(1, "#000000");
  draw.fillStyle = glow;
  draw.fillRect(0, 0, width, height);

  /** Text that does not fit ends in an ellipsis. */
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight = 500,
    max = width - x - edge,
  ) {
    draw!.font = `${weight} ${size}px ${family}`;
    draw!.fillStyle = color;
    let shown = value;
    while (shown.length > 1 && draw!.measureText(shown).width > max) {
      shown = `${shown.slice(0, -2).trimEnd()}…`;
    }
    draw!.fillText(shown, x, y);
  }

  text(`${username}'s Wrapped${running ? " so far" : ""}`, edge, 130, 36, "#a1a1aa");
  text(name, edge, 240, 96, "#ffffff", 300);

  if (face) {
    const size = 560;
    const x = (width - size) / 2;
    draw.save();
    draw.beginPath();
    draw.arc(width / 2, 300 + size / 2, size / 2, 0, 2 * Math.PI);
    draw.clip();
    const side = Math.min(face.naturalWidth, face.naturalHeight);
    draw.drawImage(
      face,
      (face.naturalWidth - side) / 2,
      (face.naturalHeight - side) / 2,
      side,
      side,
      x,
      300,
      size,
      size,
    );
    draw.restore();
  }

  function list(title: string, entries: Entry[], x: number) {
    const max = width / 2 - edge - 20;
    text(title, x, 980, 32, "#a1a1aa", 500, max);
    entries.forEach((entry, index) => {
      text(`${index + 1}  ${entry.name}`, x, 1050 + index * 70, 36, "#ffffff", 500, max);
    });
  }
  list("Top artists", artists, edge);
  list("Top tracks", tracks, width / 2 + 20);

  text("Plays", edge, 1500, 32, "#a1a1aa");
  text(count(plays), edge, 1600, 96, "#58bfff", 300, width / 2 - edge);
  if (genre) {
    text("Top genre", width / 2 + 20, 1500, 32, "#a1a1aa");
    text(genre.name, width / 2 + 20, 1590, 56, "#58bfff", 300);
  }
  text("fm.elisiei.cc", edge, height - 90, 32, "#8d8d96");

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png");
  });
}
