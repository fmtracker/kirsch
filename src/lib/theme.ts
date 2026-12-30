import type { Profile } from "./server/femme/schemas.ts";

export type Theme = Omit<Profile["theme"], "by">;

/** What there is to choose from. Nothing else, so that every profile can be read. */
export const choices = {
  font: {
    name: "Font",
    options: [
      { value: "standard", name: "Standard" },
      { value: "serif", name: "Serif" },
      { value: "mono", name: "Typewriter" },
    ],
  },
  corners: {
    name: "Corners",
    options: [
      { value: "standard", name: "Standard" },
      { value: "square", name: "Square" },
      { value: "round", name: "Round" },
    ],
  },
  texture: {
    name: "Background",
    options: [
      { value: "none", name: "Plain" },
      { value: "dots", name: "Dots" },
      { value: "lines", name: "Lines" },
      { value: "grain", name: "Grain" },
    ],
  },
  cards: {
    name: "Panels",
    options: [
      { value: "standard", name: "Standard" },
      { value: "glass", name: "Glass" },
      { value: "outline", name: "Outline" },
    ],
  },
} satisfies {
  [Part in keyof Theme]: { name: string; options: { value: Theme[Part]; name: string }[] };
};

export const isStandard = (theme: Theme) =>
  Object.values(choices).every(
    ({ options }, i) =>
      [theme.font, theme.corners, theme.texture, theme.cards][i] === options[0]!.value,
  );

/** For the element with the class `themed`. */
export const themeData = ({ font, corners, texture, cards }: Theme) => ({
  "data-font": font,
  "data-corners": corners,
  "data-texture": texture,
  "data-cards": cards,
});
