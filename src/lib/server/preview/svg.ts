/** The picture a shared link to a profile or a Wrapped shows, as an SVG. */
import { mix, readable } from "../../accent.ts";
import { plural } from "../../format.ts";

export const previewSize = { width: 1200, height: 630 };

export type Preview = {
  label: string;
  title: string;
  plays: number;
  /** Most played first. */
  artists: string[];
  /** The first artist's picture as a data URI. */
  face: string | null;
  accent: string;
  /** Where the site is. */
  address: string;
};

/** What Manrope has letters for. Anything else would come out as blocks. */
export const writable =
  /^[\x20-\x7e\u00a0-\u0113\u0116-\u012b\u012e-\u0131\u0134-\u0137\u0139-\u013e\u0141-\u0148\u014a-\u014d\u0150-\u017e\u0218-\u021b\u0384-\u038a\u038c\u038e-\u03a1\u03a3-\u03ce\u0400-\u045f\u1ea0-\u1ef9\u2013\u2014\u2018-\u201a\u201c-\u2022\u2026]+$/;

const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const escaped = (text: string) => text.replace(/[&<>"]/g, (sign) => escapes[sign]!);

export function previewSvg(preview: Preview): string {
  const { label, title, plays, artists, face, accent, address } = preview;
  const color = readable(accent);
  const { width, height } = previewSize;
  const rows = artists
    .map((name, index) => ({ place: index + 1, name: name.normalize("NFC") }))
    .filter(({ name }) => writable.test(name))
    .slice(0, 5)
    .map(
      ({ place, name }, row) =>
        `<text x="72" y="${326 + row * 48}" fill="#8d8d96">${place}</text>` +
        `<text x="112" y="${326 + row * 48}" fill="url(#name)">${escaped(name)}</text>`,
    );
  // A name of 32 letters must end before the picture begins.
  const titleSize = Math.min(92, Math.floor(1070 / title.length));

  // The background is the same along each row: a round glow made the file half as large again.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<defs>
<linearGradient id="glow" x2="0" y2="1"><stop offset="0" stop-color="${mix(color, "#000000", 0.3)}"/><stop offset="1" stop-color="#000000"/></linearGradient>
<linearGradient id="name" gradientUnits="userSpaceOnUse" x1="600" y1="0" x2="680" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<clipPath id="round"><circle cx="938" cy="290" r="190"/></clipPath>
</defs>
<rect width="${width}" height="${height}" fill="url(#glow)"/>
${face ? `<image href="${face}" x="748" y="100" width="380" height="380" preserveAspectRatio="xMidYMid slice" clip-path="url(#round)"/>` : ""}
<g font-family="Manrope" font-weight="500" font-size="32">
<text x="72" y="100" font-size="30" fill="#a1a1aa">${escaped(label)}</text>
<text x="70" y="200" font-size="${titleSize}" font-weight="300" fill="#ffffff">${escaped(title)}</text>
${rows.length > 0 ? `<text x="72" y="272" font-size="24" fill="#a1a1aa">Top artists</text>${rows.join("")}` : ""}
<text x="72" y="580" font-size="36" fill="${color}">${plural(plays, "play")}</text>
<text x="1128" y="580" font-size="28" text-anchor="end" fill="#a1a1aa">${escaped(address)}</text>
</g>
</svg>`;
}
