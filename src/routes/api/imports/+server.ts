import { json } from "@sveltejs/kit";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = ({ request, locals }) =>
  answer(async () => {
    // femme wants the length up front, so the whole file is read first.
    const file = new Uint8Array(await request.arrayBuffer());
    if (file.byteLength > 32 * 1024 * 1024)
      return refuse("A file is at most 32 MB, send it in pieces", 413);
    return json(await locals.femme.startImport(file), { status: 202 });
  });
