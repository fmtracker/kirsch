import { prefersReducedMotion } from "svelte/motion";

/** What makes the site easier to use. A cookie keeps what is on, and app.css follows `data-aids`. */
export const aids = [
  {
    value: "motion",
    name: "Reduce motion",
    hint: "Stops animations, moving backgrounds and animated pictures of profiles. When your device asks for less motion, they stop without this too.",
  },
  {
    value: "contrast",
    name: "Higher contrast",
    hint: "Makes gray text and outlines brighter.",
  },
  { value: "text", name: "Larger text", hint: "Makes everything but titles larger." },
  {
    value: "links",
    name: "Underline links",
    hint: "Links in text then differ by more than their color.",
  },
  {
    value: "font",
    name: "Standard font on profiles",
    hint: "Shows you every profile in the font of this site, whatever its owner chose.",
  },
] as const;
export type Aid = (typeof aids)[number]["value"];

/** The ones a cookie or an attribute names, and nothing else it may say. */
export const readAids = (text = ""): Aid[] => {
  const named = text.split(" ");
  return aids.map(({ value }) => value).filter((value) => named.includes(value));
};

let still = $state(
  typeof document !== "undefined" &&
    readAids(document.documentElement.dataset.aids).includes("motion"),
);

/** In the browser, without loading the page again. */
export function showAids(on: Aid[]) {
  document.documentElement.dataset.aids = on.join(" ");
  still = on.includes("motion");
}

/** Asked for by the device or in the settings. */
export const reducedMotion = {
  get current() {
    return prefersReducedMotion.current || still;
  },
};
