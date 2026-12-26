import { json } from "@sveltejs/kit";
import { renderAbout } from "#lib/server/about.ts";
import { answer, refuse } from "#lib/server/errors.ts";
import type { RequestHandler } from "./$types";

/** What the text of the editor will look like. */
export const POST: RequestHandler = ({ request, locals }) =>
  answer(async () => {
    if (!(await locals.getUser())) return refuse("Sign in first", 401);
    const source = await request.text();
    if (source.length > 20_000) return refuse("This is too long", 413);
    return json({ html: renderAbout(source) });
  });
