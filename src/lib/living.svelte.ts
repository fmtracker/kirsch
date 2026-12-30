import { firstColorOf } from "./picture.ts";

/** The colour of the first of these images that has one, read again when they change. */
export function colorFrom(images: () => string[]): { readonly current: string | null } {
  // As one text, so that the same images loaded again do not count as new.
  const from = $derived(images().join("\n"));
  let current = $state.raw<string | null>(null);
  $effect(() => {
    let stale = false;
    // The last colour stays until the next one is known.
    void firstColorOf(from ? from.split("\n") : []).then((color) => {
      if (!stale) current = color;
    });
    return () => {
      stale = true;
    };
  });
  return {
    get current() {
      return current;
    },
  };
}
