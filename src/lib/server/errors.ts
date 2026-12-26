/** What a visitor is told when femme says no. */
import { json } from "@sveltejs/kit";
import { FemmeError } from "./femme/client.ts";

export function friendly(error: FemmeError): string {
  if (error.status === 429) {
    return error.retryAfter
      ? `Too many requests. Try again in ${error.retryAfter} seconds`
      : "Too many requests. Try again later";
  }
  if (error.status >= 500) return "fmtracker is not answering. Try again in a moment";
  return error.message.charAt(0).toUpperCase() + error.message.slice(1);
}

/** For endpoints called from a page's script: errors become `{ message }` with femme's status. */
export async function answer(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof FemmeError)) throw error;
    return json({ message: friendly(error) }, { status: error.status });
  }
}

export const refuse = (message: string, status = 400) => json({ message }, { status });
