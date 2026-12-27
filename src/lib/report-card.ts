/** A part of the report as a 1080 × 1350 picture, drawn in the browser. */
import { defaultAccent, mix, readable } from "./accent.ts";
import { type Drawable, picture, type Sheet, sheet } from "./canvas.ts";
import { countryName } from "./countries.ts";
import { count, listeningTime, plural } from "./format.ts";
import { type Period, periodNames } from "./period.ts";
import { colorOf } from "./picture.ts";
import type { TopItem } from "./server/femme/schemas.ts";

/** The parts of a report there is a picture of, and what they are called. */
export const parts = {
  summary: "listening",
  artists: "top artists",
  albums: "top albums",
  tracks: "top tracks",
  genres: "top genres",
  countries: "top countries",
  years: "top release years",
  when: "listening clock",
} as const;
export type Part = keyof typeof parts;
export type TopPart = Exclude<Part, "summary" | "when">;

type Summary = {
  plays: number;
  listening_ms: number;
  unknown_duration_plays: number;
  artists: number;
  albums: number;
  tracks: number;
};

export type Card = {
  /** The picture behind the first place. */
  art: { kind: "artists" | "albums"; id: number } | null;
} & (
  | { part: "summary"; summary: Summary; artists: TopItem[]; tracks: TopItem[] }
  /** Weekdays begin with Monday. */
  | { part: "when"; hours: number[]; weekdays: number[] }
  | { part: TopPart; items: TopItem[] }
);

export const spanOf = (period: Period) =>
  period === "all" ? "all time" : `last ${periodNames[period].toLowerCase()}`;

export const nameIn = (part: Part, item: TopItem) =>
  part === "countries" ? countryName(item.name) : item.name;

export const peakOf = (hours: number[]) =>
  `${String(hours.indexOf(Math.max(...hours))).padStart(2, "0")}:00`;

const width = 1080;
const height = 1350;
const edge = 72;
const inner = width - 2 * edge;
const grey = "#a1a1aa";

/** A photo, or null also for the drawing that stands in for a missing one, which is no bitmap. */
const photo = (src: string): Promise<ImageBitmap | null> =>
  fetch(src)
    .then((answer) => answer.blob())
    .then(createImageBitmap)
    .catch(() => null);

/** The files say no size, and without one a canvas takes any part of them. */
async function flag(code: string): Promise<HTMLImageElement | null> {
  const svg = await (await fetch(`/flags/${code}.svg`)).text();
  const sized = svg.replace(
    "<svg ",
    '<svg width="60" height="40" preserveAspectRatio="xMidYMid slice" ',
  );
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  const image = await picture(url);
  URL.revokeObjectURL(url);
  return image;
}

/** `line` is what the largest text stands on. */
type Look = { paper: Sheet; color: string; hero: boolean; line: number };

export async function drawReport(
  card: Card,
  { name, period, accent }: { name: string; period: Period; accent: string | null },
): Promise<Blob> {
  const source = card.art && `/art/${card.art.kind}/${card.art.id}?size=large`;
  const [paper, hero, own] = await Promise.all([
    sheet(width, height),
    source === null ? null : photo(source),
    source === null ? null : colorOf(source).catch(() => null),
  ]);
  const { draw, text, cover, finish } = paper;
  const color = readable(own ?? accent ?? defaultAccent);
  const items = "items" in card ? card.items.slice(0, hero ? 5 : 10) : [];
  // A short list leaves its room to the picture above.
  let line = 1250 - 100 * items.length;
  if (card.part === "summary") line = hero ? 680 : 460;

  if (!hero) {
    const glow = draw.createRadialGradient(width, 0, 0, width, 0, 1300);
    glow.addColorStop(0, mix(color, "#000000", 0.45));
    glow.addColorStop(1, "#000000");
    draw.fillStyle = glow;
    draw.fillRect(0, 0, width, height);
  } else {
    const foot = card.part === "summary" ? 860 : line + 120;
    cover(hero, 0, 0, width, foot);
    const fade = draw.createLinearGradient(0, 0, 0, foot + 1);
    // Dark behind the title too, whatever the picture.
    fade.addColorStop(0, "rgb(0 0 0 / 0.7)");
    fade.addColorStop(0.25, "rgb(0 0 0 / 0.1)");
    fade.addColorStop(0.5, "rgb(0 0 0 / 0.2)");
    fade.addColorStop(1, "#000000");
    draw.fillStyle = fade;
    draw.fillRect(0, 0, width, foot + 1);
  }

  const span = spanOf(period);
  draw.textAlign = "right";
  text(span, width - edge, 108, 32, hero ? "#ffffff" : grey, 500, 260);
  draw.textAlign = "left";
  text(`${name}'s ${parts[card.part]}`, edge, 108, 36, "#ffffff", 700, inner - 280);

  const look = { paper, color, hero: !!hero, line };
  if (card.part === "summary") drawSummary(card, look);
  else if (card.part === "when") drawClock(card, look);
  else await drawTop(card.part, items, look);

  text("fm.elisiei.cc", edge, height - 48, 28, grey);
  return finish();
}

async function drawTop(part: TopPart, items: TopItem[], { paper, color, line }: Look) {
  const { draw, text, fitted, cover } = paper;
  const [first, ...others] = items;
  if (!first) return;
  const pictured = part === "artists" || part === "albums";
  const [mark, ...thumbs] = await Promise.all(
    items.map(async (item): Promise<Drawable | null> => {
      if (part === "countries") return flag(item.name).catch(() => null);
      // The first one has its picture behind it.
      if (!pictured || item === first || item.id === undefined) return null;
      return photo(`/art/${part}/${item.id}?size=small`);
    }),
  );

  const winner = nameIn(part, first);
  text(winner, edge, line, fitted(winner, 44, 112, 300, inner), "#ffffff", 300, inner);
  if (mark) cover(mark, edge, line + 27, 60, 40);
  text(
    [first.artist, plural(first.plays, "play")].filter(Boolean).join(" · "),
    mark ? edge + 78 : edge,
    line + 58,
    36,
    color,
    500,
    inner,
  );

  const left = pictured || part === "countries" ? 156 : 80;
  for (const [index, item] of others.entries()) {
    const y = line + 100 + index * 100;
    for (const [share, tone] of [
      [1, 0.12],
      [item.plays / first.plays, 0.3],
    ] as const) {
      draw.fillStyle = mix(color, "#000000", tone);
      draw.beginPath();
      draw.roundRect(edge, y, Math.max(32, share * inner), 84, 16);
      draw.fill();
    }
    text(String(index + 2), edge + 24, y + 53, 30, grey, 500, 48);

    const thumb = thumbs[index];
    if (part === "countries") {
      if (thumb) cover(thumb, edge + 78, y + 22, 60, 40);
    } else if (pictured) {
      draw.save();
      draw.beginPath();
      draw.roundRect(edge + 76, y + 12, 60, 60, part === "artists" ? 30 : 8);
      draw.clip();
      draw.fillStyle = mix(color, "#000000", 0.4);
      draw.fillRect(edge + 76, y + 12, 60, 60);
      draw.textAlign = "center";
      if (thumb) cover(thumb, edge + 76, y + 12, 60, 60);
      else {
        const initial = String.fromCodePoint(item.name.codePointAt(0)!).toUpperCase();
        text(initial, edge + 106, y + 52, 28, color, 500, 60);
      }
      draw.restore();
    }

    const room = inner - left - 220;
    text(nameIn(part, item), edge + left, y + (item.artist ? 39 : 54), 34, "#ffffff", 500, room);
    if (item.artist) text(item.artist, edge + left, y + 68, 24, grey, 500, room);
    draw.textAlign = "right";
    text(plural(item.plays, "play"), width - edge - 20, y + 53, 28, "#ffffff", 500, 190);
    draw.textAlign = "left";
  }
}

function drawSummary(
  { summary, artists, tracks }: Extract<Card, { part: "summary" }>,
  { paper, color, hero, line }: Look,
) {
  const { draw, text } = paper;
  const plays = count(summary.plays);
  text(plays, edge - 6, line, 168, "#ffffff", 300, inner - 120);
  const after = edge + draw.measureText(plays).width + 16;
  text(summary.plays === 1 ? "play" : "plays", after, line, 44, color, 500, 120);

  const time = listeningTime(summary.listening_ms, summary.unknown_duration_plays, summary.plays);
  const listened =
    typeof time.value === "number" ? `${time.before}${count(time.value)}${time.unit}` : time.value;
  for (const [x, label, value, room] of [
    [edge, "Listening time", listened, 340],
    [432, "Artists", count(summary.artists), 180],
    [632, "Albums", count(summary.albums), 180],
    [832, "Tracks", count(summary.tracks), 176],
  ] as const) {
    text(label, x, line + 84, 26, grey, 500, room);
    text(value, x, line + 134, 44, "#ffffff", 500, room);
  }

  const step = hero ? 62 : 96;
  const half = inner / 2 - 20;
  for (const [x, label, items] of [
    [edge, "Top artists", artists],
    [width / 2 + 20, "Top tracks", tracks],
  ] as const) {
    text(label, x, line + 220, 28, color, 500, half);
    for (const [index, item] of items.slice(0, 5).entries()) {
      const y = line + 220 + (index + 1) * step;
      text(String(index + 1), x, y, 34, grey, 500, 40);
      text(item.name, x + 44, y, 34, "#ffffff", 500, half - 44);
    }
  }
}

function drawClock({ hours, weekdays }: Extract<Card, { part: "when" }>, { paper, color }: Look) {
  const { draw, text } = paper;
  const [x, y, hole, rim] = [width / 2, 560, 140, 330];
  const angle = (hour: number) => (hour / 24) * 2 * Math.PI - Math.PI / 2;

  draw.lineWidth = 2;
  draw.strokeStyle = mix(color, "#000000", 0.3);
  for (const radius of [hole, (hole + rim) / 2, rim]) {
    draw.beginPath();
    draw.arc(x, y, radius, 0, 2 * Math.PI);
    draw.stroke();
  }
  const most = Math.max(1, ...hours);
  for (const [hour, plays] of hours.entries()) {
    if (plays === 0) continue;
    const [from, to] = [angle(hour + 0.1), angle(hour + 0.9)];
    draw.fillStyle = plays === most ? "#ffffff" : color;
    draw.beginPath();
    draw.arc(x, y, hole + Math.max(10, (plays / most) * (rim - hole)), from, to);
    draw.arc(x, y, hole, to, from, true);
    draw.fill();
  }

  draw.textAlign = "center";
  // Midnight is at the top.
  for (const hour of [0, 6, 12, 18]) {
    const [across, down] = [Math.cos(angle(hour)), Math.sin(angle(hour))];
    const label = String(hour).padStart(2, "0");
    text(label, x + across * (rim + 40), y + down * (rim + 40) + 10, 28, grey, 500, 60);
  }
  text(peakOf(hours), x, y + 10, 68, "#ffffff", 300, 220);
  text("busiest hour", x, y + 52, 26, grey, 500, 220);

  const top = Math.max(1, ...weekdays);
  const step = inner / 7;
  for (const [index, plays] of weekdays.entries()) {
    const tall = Math.max(8, (plays / top) * 150);
    draw.fillStyle = plays === 0 ? "#303438" : plays === top ? "#ffffff" : color;
    draw.beginPath();
    draw.roundRect(edge + index * step + 8, 1190 - tall, step - 16, tall, 12);
    draw.fill();
    const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]!;
    text(day, edge + (index + 0.5) * step, 1230, 26, grey, 500, step);
  }
  draw.textAlign = "left";
}
