import { json } from "@sveltejs/kit";
import { answer } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ url, params, locals }) =>
  answer(async () => {
    const q = url.searchParams.get("q")?.trim().slice(0, 200) ?? "";
    const found = q ? await locals.femme.search(q, { kind: params.kind, limit: 8 }) : {};
    return json(found[params.kind] ?? []);
  });
