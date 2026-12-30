import { error } from "@sveltejs/kit";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm?url";
import { read } from "$app/server";
import { type Span, spanKey, spanName, spanRange } from "../../wrapped.ts";
import { ArtStore, artOf, artResponse } from "../art.ts";
import type { Femme } from "../femme/client.ts";
import type { Profile, Site } from "../femme/schemas.ts";
import { withLocale } from "../locale.ts";
import light from "./manrope-light.ttf?url";
import medium from "./manrope-medium.ttf?url";
import { type Preview, previewSvg } from "./svg.ts";

const previews = new ArtStore({ limit: 2, maxBytes: 32 * 1024 * 1024 });

let fonts: Promise<Uint8Array[]> | undefined;

async function start() {
  const [code, ...faces] = await Promise.all(
    [wasm, light, medium].map((file) => read(file).arrayBuffer()),
  );
  await initWasm(code!);
  return faces.map((face) => new Uint8Array(face));
}

/** The SVG as a PNG, that many times as large. Its text can only be in Manrope. */
export async function draw(svg: string, zoom = 1): Promise<Uint8Array<ArrayBuffer>> {
  const fontBuffers = await (fonts ??= start().catch((cause: unknown) => {
    fonts = undefined;
    throw cause;
  }));
  const drawing = new Resvg(svg, {
    font: { fontBuffers, defaultFontFamily: "Manrope" },
    fitTo: { mode: "zoom", value: zoom },
  });
  const image = drawing.render();
  try {
    return new Uint8Array(image.asPng());
  } finally {
    image.free();
    drawing.free();
  }
}

async function load(
  femme: Femme,
  site: Site,
  { username, accent_color }: Pick<Profile, "username" | "accent_color">,
  span: Span | null,
  now: number,
) {
  // Everyone gets the same picture, so it cannot follow the visitor's time zone.
  const range = span ? { ...spanRange(span, "UTC"), tz: "UTC" } : {};
  const [summary, { items }] = await Promise.all([
    femme.summary(username, range),
    femme.top(username, "artists", { ...range, limit: 10 }),
  ]);
  const first = items[0]?.id;
  // Without the face it is still a picture.
  const face =
    first === undefined ? null : await artOf(femme, "artists", first, "large").catch(() => null);
  const shown = face && !face.placeholder ? face : null;
  const running = span !== null && spanRange(span, "UTC").to > now;
  const preview: Preview = {
    label: span ? `${username}'s Wrapped${running ? " so far" : ""}` : `Listening on ${site.name}`,
    title: span ? spanName(span) : username,
    plays: summary.plays,
    artists: items.map((artist) => artist.name),
    accent: accent_color ?? site.accent,
    address: site.address,
    face: shown && `data:${shown.type};base64,${Buffer.from(shown.body).toString("base64")}`,
  };
  return {
    // Kept for everyone, so its numbers cannot follow the visitor's locale either.
    body: await draw(withLocale("en", () => previewSvg(preview))),
    type: "image/png",
    // Drawn again soon when the face may still be found.
    placeholder: first !== undefined && shown === null,
  };
}

/** `femme` must be the one without a session: the picture is kept and shown to everyone. */
export async function previewResponse(femme: Femme, site: Site, name: string, span: Span | null) {
  const now = Math.floor(Date.now() / 1000);
  if (span && spanRange(span, "UTC").from > now) error(404, "That time has not come yet");
  // Asked every time, so a profile that became private or was deleted is gone at once.
  const profile = await femme.getProfile(name);
  const key = [
    profile.username,
    span ? spanKey(span) : "",
    profile.accent_color ?? site.accent,
    site.address,
    site.name,
  ].join(" ");
  const picture = await previews.get(key, () => load(femme, site, profile, span, now));
  return artResponse(picture, `public, max-age=${picture.placeholder ? 300 : 3600}`);
}
