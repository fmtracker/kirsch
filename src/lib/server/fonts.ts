import * as v from "valibot";
import { fontName } from "#lib/theme.ts";
import { ArtStore, type Picture } from "./art.ts";

/**
 * Fonts of Google for the profiles that chose one. Browsers get them from this server, so that Google does not learn who
 * looks at which profile.
 */
const files = "https://fonts.gstatic.com/s/";
/** Google gives woff2 files only to a browser that it knows, by all of this. */
const browser =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

/** Waits 3 seconds for an answer, as a profile waits for its stylesheet. A slow phone may take longer for the rest. */
async function ask(url: string): Promise<Response> {
  const late = new AbortController();
  const timer = setTimeout(() => late.abort(), 3000);
  try {
    return await fetch(url, {
      headers: { "user-agent": browser },
      signal: late.signal,
      redirect: "error",
    });
  } finally {
    clearTimeout(timer);
  }
}

const directory = v.object({
  familyMetadataList: v.array(
    v.object({ family: v.string(), classifications: v.array(v.string()) }),
  ),
});
let kept: { names: Promise<string[]>; until: number } | undefined;

/**
 * The names of all fonts that can be read: not those of symbols, bar codes or blocks.
 * shortcut: this is what the site of Google Fonts itself reads, their documented list needs a key; when it goes, ask for one.
 */
export function fontNames(): Promise<string[]> {
  if (!kept || kept.until < Date.now()) {
    const names = ask("https://fonts.google.com/metadata/fonts").then(async (response) => {
      if (!response.ok) throw new Error(`Google Fonts answered ${response.status}`);
      return v
        .parse(directory, await response.json())
        .familyMetadataList.filter(
          ({ family, classifications }) =>
            fontName.test(family) && !classifications.includes("Symbols"),
        )
        .map(({ family }) => family);
    });
    const now = { names, until: Date.now() + 86_400_000 };
    names.catch(() => (now.until = Date.now() + 60_000));
    kept = now;
  }
  return kept.names;
}

/** The font someone means, or null when Google has none like that. */
export async function findFont(text: string): Promise<string | null> {
  const wanted = text.trim().replace(/\s+/g, " ").toLowerCase();
  return (await fontNames()).find((name) => name.toLowerCase() === wanted) ?? null;
}

const styles = new ArtStore({ maxBytes: 8 * 1024 * 1024 });
const none: Picture = { body: new Uint8Array(), type: "text/css", placeholder: true };

/** The stylesheet of a font, with its files at this server. Null when there is no such font. */
export async function fontStyle(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const style = await styles.get(name, async () => {
    // Without the list a font still shows.
    const names = await fontNames().catch(() => [name]);
    if (!names.includes(name)) return none;
    // A font without one of the weights is given without it, and one with none of them is refused.
    const query = new URLSearchParams({
      family: `${name}:wght@300;400;500;700`,
      display: "swap",
    });
    const response = await ask(`https://fonts.googleapis.com/css2?${query}`);
    if (response.status === 400) return none;
    if (!response.ok) throw new Error(`Google Fonts answered ${response.status}`);
    const css = (await response.text()).replaceAll(files, "/fonts/s/");
    return { body: new TextEncoder().encode(css), type: "text/css", placeholder: false };
  });
  return style.placeholder ? null : style.body;
}

/** A file that such a stylesheet names, or null when the path is none. */
export async function fontFile(path: string): Promise<Response | null> {
  if (!/^[a-z0-9]+\/v\d+\/[\w.-]+\.woff2$/.test(path)) return null;
  const response = await ask(files + path);
  if (response.ok) return response;
  await response.body?.cancel();
  if (response.status === 404) return null;
  throw new Error(`Google Fonts answered ${response.status}`);
}
