import type { Profile } from "./server/femme/schemas.ts";

/** What the name of a font of Google is made of. Nothing in it can end a string of CSS. */
export const fontName = /^[A-Z0-9][A-Za-z0-9 ]{0,48}[A-Za-z0-9]$/;

export type Theme = Omit<Profile["theme"], "by">;

/** What there is to choose from, besides a font of Google. Nothing else, so that every profile can be read. */
export const choices = {
  font: {
    name: "Font",
    options: [
      { value: "standard", name: "Standard" },
      { value: "serif", name: "Serif" },
      { value: "mono", name: "Typewriter" },
      // Written as femme takes the name of any font.
      { value: "Monocraft", name: "Monocraft" },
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

/** The font of Google that a theme has, if it has one. */
export const googleFont = ({ font }: Pick<Theme, "font">) =>
  choices.font.options.some(({ value }) => value === font) ? null : font;

/** Next to `themeData`, for a font that is no choice of the stylesheet. */
export const fontStyle = (theme: Pick<Theme, "font">) => {
  const name = googleFont(theme);
  return name && `--font-sans: "${name}", "Manrope Variable", ui-sans-serif, system-ui, sans-serif`;
};

export const fontAddress = (name: string) => `/fonts/${encodeURIComponent(name)}`;

/** How a profile looks, for a preview of it. */
export type Look = {
  theme: Theme;
  /** `default`, `banner`, `cover`, `week` or a colour. */
  accent: string;
  /** Addresses of the covers that an accent can come from. */
  covers: Record<"cover" | "week", string[]>;
};
