/** The picture of a milestone, as an SVG: a record with what was playing, and rays for the sound. */
import { mix, readable } from "../../accent.ts";
import { count } from "../../format.ts";
import { escaped } from "./svg.ts";

export const milestoneSize = { width: 1080, height: 1350 };

export type MilestoneCard = {
  name: string;
  plays: number;
  title: string;
  artist: string;
  day: string;
  /** The cover as a data URI. */
  cover: string | null;
  accent: string;
  address: string;
};

const [x, y] = [540, 488];
const rays = 120;

/** Between 0 and 1, and the same each time for the same milestone. */
const chance = (plays: number, ray: number) => {
  const wave = Math.sin(plays * 12.9898 + ray * 78.233) * 43758.5453;
  return wave - Math.floor(wave);
};

export function milestoneSvg(card: MilestoneCard): string {
  const { name, plays, title, artist, day, cover, accent, address } = card;
  const color = readable(accent);
  const { width, height } = milestoneSize;
  const number = count(plays);
  const lines = Array.from({ length: rays }, (_, ray) => {
    // A slow swell under the noise, so that it looks like music and not like grass.
    const swell = 0.5 + 0.5 * Math.sin((ray / rays) * Math.PI * 10 + plays);
    const reach = 18 + 82 * swell * (0.35 + 0.65 * chance(plays, ray));
    const shade = mix(color, "#ffffff", 1 - 0.6 * swell);
    return `<path d="M0 -372V-${(372 + reach).toFixed(1)}" stroke="${shade}" transform="rotate(${(ray * 360) / rays})"/>`;
  });
  const grooves = Array.from(
    { length: 24 },
    (_, ring) =>
      `<circle r="${188 + ring * 6.6}" stroke-opacity="${ring % 6 === 5 ? 0.16 : 0.06}"/>`,
  );
  // Light falls on a record in two wedges that face each other.
  const shine = [32, 212]
    .map((turn) => `<path d="M0 0L-60 -345A350 350 0 0 1 60 -345Z" transform="rotate(${turn})"/>`)
    .join("");
  const fitted = (text: string, most: number, room: number, each: number) =>
    Math.min(most, Math.floor(room / (text.length * each)));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<defs>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="900"><stop offset="0" stop-color="${mix(color, "#000000", 0.6)}"/><stop offset=".55" stop-color="${mix(color, "#000000", 0.22)}"/><stop offset="1" stop-color="#000000"/></radialGradient>
<linearGradient id="number" x2="0" y2="1"><stop offset=".2" stop-color="#ffffff"/><stop offset="1" stop-color="${mix(color, "#ffffff", 0.6)}"/></linearGradient>
<clipPath id="label"><circle r="176"/></clipPath>
</defs>
<rect width="${width}" height="${height}" fill="url(#glow)"/>
<g transform="translate(${x} ${y})">
<g stroke-width="7" stroke-linecap="round">${lines.join("")}</g>
<circle r="350" fill="#0a0a0c"/>
<g fill="none" stroke="#ffffff" stroke-width="1.5">${grooves.join("")}</g>
<g fill="#ffffff" fill-opacity=".07">${shine}</g>
<circle r="176" fill="${mix(color, "#000000", 0.25)}"/>
${cover ? `<image href="${cover}" x="-176" y="-176" width="352" height="352" preserveAspectRatio="xMidYMid slice" clip-path="url(#label)"/>` : ""}
<circle r="176" fill="none" stroke="#000000" stroke-opacity=".5" stroke-width="4"/>
<circle r="13" fill="#0a0a0c"/>
</g>
<g font-family="Manrope" font-weight="500" text-anchor="middle">
<text x="${x}" y="1130" font-size="${fitted(number, 200, 960, 0.6)}" font-weight="300" fill="url(#number)">${number}</text>
<text x="${x}" y="1178" font-size="34" fill="${color}">${plays === 1 ? "first play" : "plays"}</text>
<text x="${x}" y="1232" font-size="${title && fitted(title, 34, 920, 0.58)}" fill="#ffffff">${escaped(title)}</text>
<text x="${x}" y="1268" font-size="${artist && fitted(artist, 26, 920, 0.58)}" fill="#a1a1aa">${escaped(artist)}</text>
</g>
<g font-family="Manrope" font-weight="500" font-size="24" fill="#a1a1aa">
<text x="56" y="76" fill="#ffffff">${escaped(name)}</text>
<text x="1024" y="76" text-anchor="end">${escaped(day)}</text>
<text x="${x}" y="1318" font-size="20" text-anchor="middle">${escaped(address)}</text>
</g>
</svg>`;
}
