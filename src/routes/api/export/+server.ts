import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ request, locals }) =>
  answer(async () => {
    const response = await locals.femme.stream("/v1/me/export", request.signal);
    const headers = new Headers({ "cache-control": "private, no-store" });
    for (const name of ["content-type", "content-disposition"]) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (!headers.has("content-disposition")) {
      headers.set("content-disposition", 'attachment; filename="fmtracker-export.jsonl"');
    }
    return new Response(response.body, { headers });
  });
