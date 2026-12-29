import { fail } from "@sveltejs/kit";
import { friendly } from "./errors.ts";
import { FemmeError } from "./femme/client.ts";

/** A form action's work, where femme saying no becomes the form's message. */
export async function attempt<Done, Kept extends Record<string, string> = Record<never, string>>(
  work: () => Promise<Done>,
  kept?: Kept,
) {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof FemmeError)) throw error;
    return fail(error.status, { ...(kept as Kept), message: friendly(error) });
  }
}

/** A text field of a form, trimmed; empty when it is missing or a file. */
export function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}
