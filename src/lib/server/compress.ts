import { Readable, pipeline } from "node:stream";
import { constants, createBrotliCompress } from "node:zlib";

/** Text, but not a stream of events. Pictures are small already. */
const shrinks = /^(text\/(?!event-stream)|application\/json|image\/svg)/;

/** The response with its body compressed, where the browser takes that and it helps. */
export function compressed(request: Request, response: Response): Response {
  const { headers, body } = response;
  if (
    !body ||
    request.method !== "GET" ||
    headers.has("content-encoding") ||
    !shrinks.test(headers.get("content-type") ?? "")
  )
    return response;
  headers.append("vary", "accept-encoding");
  if (!/\bbr\b/.test(request.headers.get("accept-encoding") ?? "")) return response;
  // What the browser has already is answered without a body.
  const etag = headers.get("etag");
  if (etag && request.headers.get("if-none-match")?.includes(etag)) return response;

  const brotli = createBrotliCompress({
    // Each part of a streamed page leaves right away.
    flush: constants.BROTLI_OPERATION_FLUSH,
    // The usual 11 is for files that are compressed once.
    params: { [constants.BROTLI_PARAM_QUALITY]: 4 },
  });
  // Whichever end stops takes the other along. The reader of the body hears of an error by itself.
  pipeline(Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]), brotli, () => {});
  headers.delete("content-length");
  headers.set("content-encoding", "br");
  return new Response(Readable.toWeb(brotli) as ReadableStream<Uint8Array<ArrayBuffer>>, response);
}
