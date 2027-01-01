/** Pages to go to by name. `words` are what someone may look for there. */
type Place = { name: string; words?: string };

/** The settings, in the sections they are shown in. `path` is below /settings. */
export const settings = [
  {
    name: "Profile",
    pages: [
      {
        path: "profile",
        name: "Profile",
        words: "avatar banner background picture username about country",
      },
      { path: "shelf", name: "Shelf", words: "pin albums song" },
      { path: "eras", name: "Eras" },
      { path: "emblem", name: "Emblem and badges" },
    ],
  },
  {
    name: "Appearance",
    pages: [
      { path: "theme", name: "Theme", words: "font google corners texture cards" },
      { path: "layout", name: "Layout", words: "blocks widgets hide" },
      { path: "now-playing", name: "Now playing", words: "widget visualizer" },
    ],
  },
  {
    name: "Music",
    pages: [
      { path: "players", name: "Players", words: "token scrobbler listenbrainz last.fm" },
      { path: "connections", name: "Connections", words: "spotify connect accounts" },
      { path: "import", name: "Import and export", words: "file history download backup" },
      { path: "corrections", name: "Corrections", words: "fix rename rules" },
    ],
  },
  {
    name: "Accessibility",
    pages: [
      {
        path: "accessibility",
        name: "Accessibility",
        words: "reduce motion animations contrast larger text size underline links",
      },
    ],
  },
  {
    name: "Account",
    pages: [
      { path: "account", name: "Account", words: "password private delete" },
      { path: "apps", name: "Apps with access", words: "authorized revoke" },
      { path: "developer", name: "Developer", words: "api client oauth" },
    ],
  },
] as const satisfies readonly { name: string; pages: readonly (Place & { path: string })[] }[];
export type SettingsPage = (typeof settings)[number]["pages"][number]["path"];

export type Destination = Place & { href: string; sub: string };

/** Where the visitor can go. The first few are worth showing before anything is typed. */
export function destinations(username: string | null, isAdmin: boolean): Destination[] {
  const open = [
    { name: "Charts", href: "/charts", sub: "", words: "popular top" },
    { name: "Genres", href: "/genres", sub: "", words: "tags" },
  ];
  if (username === null) return open;
  const own = (path: string, name: string, words = "") => ({
    name,
    href: `/user/${username}${path}`,
    sub: "",
    words: `my ${words}`,
  });
  return [
    own("", "Your profile", "me"),
    own("/library", "Library", "plays history"),
    own("/report", "Report", "statistics stats"),
    { name: "Discover", href: "/discover", sub: "", words: "recommendations" },
    ...open,
    { name: "Home", href: "/home", sub: "" },
    own("/top/artists", "Top artists"),
    own("/top/albums", "Top albums"),
    own("/top/tracks", "Top tracks"),
    own("/loved", "Loved", "tracks hearts"),
    own("/playlists", "Playlists"),
    own("/milestones", "Milestones"),
    own("/wrapped", "Wrapped", "year"),
    ...settings.flatMap(({ pages }) =>
      pages.map((page) => ({ ...page, href: `/settings/${page.path}`, sub: "Settings" })),
    ),
    ...(isAdmin ? [{ name: "Admin", href: "/admin", sub: "" }] : []),
  ];
}

/** Compared without case and accents. */
export const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** How well a name fits what was typed: 0 is the name itself, 1 its beginning, 2 anything else. */
export function fit(name: string, typed: string): number {
  const [one, other] = [plain(name), plain(typed)];
  if (one === other) return 0;
  return one.startsWith(other) ? 1 : 2;
}

/** The places where each word that was typed begins one of theirs. */
export function placesFor(places: Destination[], typed: string): Destination[] {
  const wanted = plain(typed).split(/\s+/).filter(Boolean);
  return places.filter((place) => {
    const words = plain(`${place.name} ${place.words ?? ""} ${place.sub}`).split(/\s+/);
    return wanted.every((start) => words.some((word) => word.startsWith(start)));
  });
}
