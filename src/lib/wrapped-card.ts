/** The summary of a Wrapped as a 1080 × 1920 picture, drawn in the browser. */
import { mix, readable } from "./accent.ts";
import { picture, sheet } from "./canvas.ts";
import { count } from "./format.ts";
import type { Entry, Slide } from "./wrapped.ts";

type Card = {
  username: string;
  name: string;
  running: boolean;
  slides: Slide[];
  accent: string;
  /** Where the site is. */
  address: string;
};

const width = 1080;
const height = 1920;
const edge = 80;

function find<Kind extends Slide["kind"]>(slides: Slide[], kind: Kind) {
  return slides.find((slide): slide is Extract<Slide, { kind: Kind }> => slide.kind === kind);
}

export async function drawCard(card: Card): Promise<Blob> {
  const { username, name, running, slides, accent, address } = card;
  const color = readable(accent);
  const artist = find(slides, "artist")?.artist;
  const artists = find(slides, "artists")?.entries ?? (artist ? [artist] : []);
  const tracks = find(slides, "tracks")?.entries ?? [];
  const genre = find(slides, "genres")?.entries[0];
  const plays = find(slides, "plays")?.plays ?? 0;

  const face = artist?.id == null ? null : await picture(`/art/artists/${artist.id}?size=large`);

  const { draw, text, cover, finish } = await sheet(width, height);

  const glow = draw.createRadialGradient(width / 2, 500, 0, width / 2, 500, 1100);
  glow.addColorStop(0, mix(color, "#000000", 0.22));
  glow.addColorStop(1, "#000000");
  draw.fillStyle = glow;
  draw.fillRect(0, 0, width, height);

  text(`${username}'s Wrapped${running ? " so far" : ""}`, edge, 130, 36, "#a1a1aa");
  text(name, edge, 240, 96, "#ffffff", 300);

  if (face) {
    const size = 560;
    const x = (width - size) / 2;
    draw.save();
    draw.beginPath();
    draw.arc(width / 2, 300 + size / 2, size / 2, 0, 2 * Math.PI);
    draw.clip();
    cover(face, x, 300, size);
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
  text(count(plays), edge, 1600, 96, color, 300, width / 2 - edge);
  if (genre) {
    text("Top genre", width / 2 + 20, 1500, 32, "#a1a1aa");
    text(genre.name, width / 2 + 20, 1590, 56, color, 300);
  }
  text(address, edge, height - 90, 32, "#8d8d96");

  return finish();
}
