import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

/** femme's event stream, ended with femme too when the visitor leaves. */
export const GET: RequestHandler = ({ params, locals }) =>
  answer(async () => {
    const upstream = new AbortController();
    const response = await locals.femme.stream(
      `/v1/users/${encodeURIComponent(params.username)}/now-playing`,
      upstream.signal,
    );
    const reader = response.body!.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
        if (value) controller.enqueue(value);
        if (done) controller.close();
      },
      cancel() {
        upstream.abort();
      },
    });
    return new Response(body, {
      headers: {
        "content-type": "text/event-stream",
        "cache-control": "no-store",
        "x-accel-buffering": "no",
      },
    });
  });
