import { hash } from "node:crypto";
import type { Femme } from "./femme/client.ts";

/**
 * femme fetches at most 8 covers at once and answers the rest with a placeholder that browsers
 * keep. So browsers ask this server, which queues and caches them.
 */
export type Picture = { body: Uint8Array<ArrayBuffer>; type: string; placeholder: boolean };

const hour = 3_600_000;

export const placeholder: Picture = {
  body: new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0e0f11"/><g fill="none" stroke="#303438" stroke-width="2"><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="18"/><circle cx="50" cy="50" r="6"/></g></svg>',
  ),
  type: "image/svg+xml",
  placeholder: true,
};

export class ArtStore {
  readonly #limit: number;
  readonly #maxBytes: number;
  readonly #now: () => number;
  /** Oldest use first, which is the order a Map keeps. */
  readonly #cache = new Map<string, { picture: Picture; expires: number }>();
  readonly #loading = new Map<string, Promise<Picture>>();
  readonly #waiting: (() => void)[] = [];
  #running = 0;
  #bytes = 0;

  constructor({ limit = 6, maxBytes = 64 * 1024 * 1024, now = Date.now } = {}) {
    this.#limit = limit;
    this.#maxBytes = maxBytes;
    this.#now = now;
  }

  async get(key: string, load: () => Promise<Picture>): Promise<Picture> {
    const cached = this.#cache.get(key);
    if (cached) {
      this.#cache.delete(key);
      if (cached.expires > this.#now()) {
        this.#cache.set(key, cached);
        return cached.picture;
      }
      this.#bytes -= cached.picture.body.byteLength;
    }
    let loading = this.#loading.get(key);
    if (!loading) {
      loading = this.#queued(key, load).finally(() => this.#loading.delete(key));
      this.#loading.set(key, loading);
    }
    return loading;
  }

  /** A picture that was changed is asked for again. */
  forget(key: string) {
    this.#bytes -= this.#cache.get(key)?.picture.body.byteLength ?? 0;
    this.#cache.delete(key);
  }

  /** Forgets what has such a key, or everything. */
  forgetAll(prefix = "") {
    for (const key of Array.from(this.#cache.keys())) if (key.startsWith(prefix)) this.forget(key);
  }

  async #queued(key: string, load: () => Promise<Picture>): Promise<Picture> {
    if (this.#running >= this.#limit) {
      // Whoever finishes hands its place over.
      await new Promise<void>((resolve) => this.#waiting.push(resolve));
    } else {
      this.#running += 1;
    }
    try {
      const picture = await load();
      this.#keep(key, picture);
      return picture;
    } finally {
      const next = this.#waiting.shift();
      if (next) next();
      else this.#running -= 1;
    }
  }

  #keep(key: string, picture: Picture) {
    const size = picture.body.byteLength;
    if (size > this.#maxBytes) return;
    this.#cache.set(key, {
      picture,
      // Art that is missing now may be found soon.
      expires: this.#now() + (picture.placeholder ? hour / 12 : 24 * hour),
    });
    this.#bytes += size;
    for (const [oldest, entry] of this.#cache) {
      if (this.#bytes <= this.#maxBytes) break;
      this.#cache.delete(oldest);
      this.#bytes -= entry.picture.body.byteLength;
    }
  }
}

export const art = new ArtStore();

const sizes = ["small", "medium", "large"] as const;
export type ArtSize = (typeof sizes)[number];

/** Public art, which is the same whoever asks. */
export function artOf(femme: Femme, kind: string, id: string | number, size: ArtSize) {
  return art.get(`${kind}/${id}/${size}`, async (): Promise<Picture> => {
    const response = await femme.stream(
      `/v1/art/${kind}/${id}?size=${size}`,
      AbortSignal.timeout(10_000),
    );
    if (response.headers.get("x-art-source") === "placeholder") {
      await response.body?.cancel();
      return placeholder;
    }
    return {
      body: new Uint8Array(await response.arrayBuffer()),
      type: response.headers.get("content-type") ?? "image/jpeg",
      placeholder: false,
    };
  });
}

export function forgetArt(kind: string, id: number) {
  for (const size of sizes) art.forget(`${kind}/${id}/${size}`);
  // Any track can show it.
  art.forgetAll("tracks/");
}

/** What a browser has already, by its `etag`, is not sent again once it may be too old. */
export const artHeaders = (type: string, cacheControl: string, etag: string) => ({
  "content-type": type,
  "cache-control": cacheControl,
  etag: `"${etag}"`,
  // An image from femme is shown, never run.
  "content-security-policy": "default-src 'none'",
});

export function artResponse({ body, type }: Picture, cacheControl: string): Response {
  return new Response(body, { headers: artHeaders(type, cacheControl, hash("sha1", body)) });
}
