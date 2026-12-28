/** What each setting of femme is called and does. One that is not here yet shows by its key. */
type Label = {
  name: string;
  text: string;
  group: "Site" | "Features" | "Limits";
  /** Text with line breaks. */
  long?: boolean;
};

const site = (name: string, text: string, long = false): Label => ({
  name,
  text,
  group: "Site",
  long,
});
const feature = (name: string, text: string): Label => ({ name, text, group: "Features" });
const limit = (name: string, text: string): Label => ({ name, text, group: "Limits" });

const ownText = "Empty for the website's own text.";

const labels: Record<string, Label> = {
  site_name: site("Name", "In the title of every page."),
  site_address: site("Address", "As pictures to share show it, without https://."),
  site_description: site("Description", `For search engines and shared links. ${ownText}`),
  home_title: site("Title of the home page", `For visitors who are not signed in. ${ownText}`),
  home_text: site("Text of the home page", `Below that title. ${ownText}`, true),
  footer_text: site("Footer", `At the bottom of every page. ${ownText}`),
  accent: site("Accent color", "For links, charts and buttons, where a profile has no own color."),
  banner_text: site("Announcement", "Above every page. Empty for none."),
  banner_link: site(
    "Link of the announcement",
    "Where it leads: a path such as /charts, or an address with https://. Empty for none.",
  ),
  banner_tone: site("Kind of announcement", "A warning stands out more."),

  sign_ups: feature("Sign-ups", "New people can create an account."),
  shouts: feature("Shouts", "People can write on profiles. Old shouts stay."),
  playlists: feature("Playlists", "People can make playlists. Those that exist stay."),
  imports: feature("Imports", "People can bring their history from a file."),
  connections: feature("Connections", "People can connect an account elsewhere."),
  pictures: feature("Pictures", "People can choose avatars, banners and own covers."),
  apps: feature("Apps", "People can register apps. Those that exist keep working."),

  anon_rate: limit(
    "Reads without a key",
    "A minute, from one address without a token. 0 is no limit.",
  ),
  key_rate: limit("Reads with a key", "A minute, from one address with an API key. 0 is no limit."),
  registrations_per_hour: limit("New accounts", "An hour, from one address."),
  login_failures: limit("Failed sign-ins", "In 15 minutes, from one address."),
  renames_per_day: limit("New usernames", "A day, for one user."),
  pictures_per_hour: limit("New pictures", "An hour, for one user."),
  picture_bytes: limit("Size of a picture", "In bytes, for avatars and banners."),
  about_length: limit("Length of an about text", "In characters."),
  shout_length: limit("Length of a shout", "In characters."),
  shouts_per_hour: limit("New shouts", "An hour, from one user."),
  following: limit("Followed people", "How many one user can follow."),
  follows_per_hour: limit("New follows", "An hour, from one user."),
  playlists_per_user: limit("Playlists of a user", "How many one user can have."),
  playlist_tracks: limit("Tracks in a playlist", "How many one playlist can have."),
  playlist_members: limit("Members of a playlist", "How many people can change one playlist."),
  apps_per_user: limit("Apps of a user", "How many one user can register."),
  corrections_per_user: limit("Corrections of a user", "How many one user can have."),
  covers_per_hour: limit("New covers", "An hour, from one user."),
  covers_bytes: limit("Space for covers", "In bytes, for all own covers of one user."),
  imports_waiting: limit("Waiting imports", "How many one user can have at once."),
  streams_per_address: limit("Live streams", "How many one address can keep open at once."),
  musicbrainz_interval_ms: limit(
    "Pause between lookups",
    "In milliseconds, between two questions to MusicBrainz.",
  ),
  connection_busy_seconds: limit(
    "Check of a busy connection",
    "Seconds between two checks of an account that is being listened to.",
  ),
  connection_quiet_seconds: limit(
    "Check of a quiet connection",
    "Seconds between two checks of an account that nobody listens to.",
  ),
};

export const labelOf = (key: string) =>
  Object.hasOwn(labels, key) ? labels[key]! : { name: key, text: "", group: "Other" as const };
