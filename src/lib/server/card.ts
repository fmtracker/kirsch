/** What someone plays, as a picture for other sites. An SVG, so any script is written in the reader's own fonts. */
import { readable } from "#lib/accent.ts";
import type { Theme } from "#lib/theme.ts";

type Card = {
  name: string;
  label: string;
  title: string;
  artist: string;
  playing: boolean;
  /** As a data URI. */
  cover: string | null;
  accent: string;
  theme: Theme;
  address: string;
};

const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escaped = (text: string) =>
  text
    // XML has no way to write these.
    // oxlint-disable-next-line no-control-regex -- That is what they are.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|\p{Surrogate}/gu, "")
    .replace(/[&<>"]/g, (sign) => escapes[sign]!);

/** Those that a reader has. A picture on another site cannot load one of Google, so that is as usual there. */
const fonts: Record<string, string> = {
  standard: "Manrope, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
  mono: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
  Monocraft: "Monocraft, 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
};
const radii: Record<Theme["corners"], [card: number, cover: number]> = {
  standard: [12, 8],
  square: [0, 0],
  round: [28, 18],
};

export function cardSvg({
  name,
  label,
  title,
  artist,
  playing,
  cover,
  theme,
  ...rest
}: Card): string {
  const accent = readable(rest.accent);
  const [corner, inner] = radii[theme.corners];
  // What lies on a blurred cover is light, as the cover can be white: that is #494a4b under it.
  const left = cover ? 116 : 24;
  const line = (y: number, size: number, fill: string, text: string) =>
    `<text x="${left}" y="${y}" font-size="${size}" fill="${fill}">${escaped(text)}</text>`;
  const bars = [10, 18, 13, 16]
    .map(
      (height, i) =>
        `<rect class="bar" style="animation-delay:-${i * 0.37}s" x="${432 + i * 7}" y="${36 - height}" width="4" height="${height}" rx="1" fill="${accent}"/>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="120" viewBox="0 0 480 120" role="img">
<title>${escaped(`${name}: ${title}${artist && `, ${artist}`}`)}</title>
<style>.bar{transform-box:fill-box;transform-origin:bottom;animation:bar 1.1s ease-in-out infinite alternate}@keyframes bar{from{transform:scaleY(.25)}}@media(prefers-reduced-motion:reduce){.bar{animation:none}}</style>
<defs>
<clipPath id="card"><rect width="480" height="120" rx="${corner}"/></clipPath>
<clipPath id="cover"><rect x="20" y="20" width="80" height="80" rx="${inner}"/></clipPath>
<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="24"/></filter>
<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="410" x2="460"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="text"><rect width="480" height="120" fill="url(#fade)"/></mask>
</defs>
<rect width="480" height="120" rx="${corner}" fill="${theme.cards === "outline" ? "#000000" : "#0e0f11"}"/>
${theme.cards === "glass" && cover ? `<image href="${cover}" x="-40" y="-220" width="560" height="560" preserveAspectRatio="xMidYMid slice" filter="url(#blur)" clip-path="url(#card)" opacity=".25"/>` : ""}
${theme.cards === "outline" ? `<rect x="1" y="1" width="478" height="118" rx="${Math.max(0, corner - 1)}" fill="none" stroke="${accent}" stroke-width="2"/>` : ""}
${cover ? `<image href="${cover}" x="20" y="20" width="80" height="80" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover)"/>` : ""}
<g font-family="${fonts[theme.font] ?? fonts.standard}" font-weight="500" mask="url(#text)">
${line(33, 12, theme.cards === "glass" ? "#ffffff" : accent, label)}
${line(58, 18, "#ffffff", title)}
${line(79, 14, "#cfcfd3", artist)}
${line(100, 11, "#cfcfd3", `${name} on ${rest.address}`)}
</g>
${playing ? bars : ""}
</svg>`;
}
