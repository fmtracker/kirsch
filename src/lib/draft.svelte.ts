import type { SubmitFunction } from "$app/forms";

/**
 * What someone changed in a form of settings and did not save yet. Only the changes are kept, so
 * that a page that loads its data again does not lose them.
 */
export class Draft<Values extends Record<string, string | boolean>> {
  changes = $state<Partial<Values>>({});
  busy = $state(false);
  saved = $state(false);
  error = $state("");
  readonly #stored: () => Values;

  constructor(stored: () => Values) {
    this.#stored = stored;
  }

  get now(): Values {
    return { ...this.#stored(), ...this.changes };
  }

  get dirty(): boolean {
    const stored = this.#stored();
    return Object.entries(this.changes).some(([key, value]) => value !== stored[key]);
  }

  reset = () => {
    this.changes = {};
    this.error = "";
  };

  /** For `enhance` of the form. */
  submit: SubmitFunction = () => {
    const sent = { ...this.changes };
    this.busy = true;
    this.error = "";
    return async ({ result, update }) => {
      await update({ reset: false });
      this.busy = false;
      if (result.type === "failure") this.error = String(result.data?.message ?? "");
      if (result.type !== "success") return;
      // What was typed while it was saving is still a change.
      this.changes = Object.fromEntries(
        Object.entries(this.changes).filter(([key, value]) => value !== sent[key]),
      ) as Partial<Values>;
      this.saved = true;
      setTimeout(() => (this.saved = false), 2500);
    };
  };
}
