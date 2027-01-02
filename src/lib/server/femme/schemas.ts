/** femme's answers, as in its openapi.yaml. Parsing them is what catches drift. */
import * as v from "valibot";
import { fontName } from "#lib/theme.ts";

const int = v.pipe(v.number(), v.integer());
const text = v.string();
/** Goes into styles and drawings as it is. */
const color = v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/));
const named = v.object({ id: int, name: text });
const titled = v.object({ id: int, title: text });
const playRow = v.object({ id: int, name: text, plays: int, listeners: int });
/** The album a track was played from most. A femme from before January 2027 does not name it. */
const trackAlbum = v.optional(v.nullable(titled));
const totals = { plays: int, listening_ms: int, unknown_duration_plays: int };

export const apiError = v.object({ error: v.object({ code: text, message: text }) });

/** Someone as lists show them. */
const person = { username: text, display_name: v.nullable(text), avatar: v.nullable(text) };

/** How a profile shows what its user is playing. */
const widgetFields = {
  color: v.union([v.picklist(["cover", "accent"]), color]),
  visualizer: v.picklist(["bars", "mirror", "blocks", "dots", "wave", "rings", "none"]),
  background: v.picklist(["moving", "still", "none"]),
  cover: v.boolean(),
  client: v.boolean(),
};
const widget = v.object(widgetFields);
const country = v.nullable(v.pipe(text, v.regex(/^[A-Z]{2}$/)));
const role = v.picklist(["owner", "moderator"]);
const accent = v.nullable(v.union([v.picklist(["banner", "cover", "week"]), color]));

export const user = v.object({
  ...person,
  banner: v.nullable(text),
  background: v.nullable(text),
  background_blur: v.boolean(),
  accent,
  banner_color: v.nullable(color),
  country,
  widget: v.object({ ...widgetFields, visibility: v.picklist(["everyone", "me"]) }),
  is_private: v.boolean(),
  is_admin: v.boolean(),
  role: v.nullable(role),
  created_at: int,
});
export const me = v.object({ ...user.entries, has_plays: v.boolean() });
export const session = v.object({ token: text, user });

export const site = v.object({
  name: text,
  /** Empty, like the texts below, for what this website says by itself. */
  description: text,
  home_title: text,
  home_text: text,
  footer_text: text,
  address: text,
  accent: color,
  banner: v.nullable(
    v.object({ text, link: v.nullable(text), tone: v.picklist(["info", "warning"]) }),
  ),
  features: v.object({
    sign_ups: v.boolean(),
    shouts: v.boolean(),
    playlists: v.boolean(),
    imports: v.boolean(),
    connections: v.boolean(),
    pictures: v.boolean(),
    apps: v.boolean(),
  }),
  limits: v.object({
    shout_length: int,
    about_length: int,
    playlist_tracks: int,
    playlist_members: int,
    picture_bytes: int,
  }),
});

export const adminOverview = v.object({
  users: int,
  new_users: int,
  active_users: int,
  suspended: int,
  listening_now: int,
  plays_day: int,
  plays_week: int,
  lookups_waiting: int,
  imports_waiting: int,
  imports_failed: int,
  connections: int,
  connections_failing: int,
  database_bytes: int,
  worker_running: v.boolean(),
  environment: v.object({
    connections_key: v.boolean(),
    bucket: v.boolean(),
    musicbrainz_mirror: v.boolean(),
    public_url: v.boolean(),
    web_url: v.boolean(),
    trust_proxy: v.boolean(),
  }),
});
const accountFields = {
  ...person,
  id: int,
  role: v.nullable(role),
  is_private: v.boolean(),
  suspended_at: v.nullable(int),
  created_at: int,
};
export const adminUsers = v.object({
  items: v.array(v.object(accountFields)),
  next: v.nullable(int),
});
export const adminUser = v.object({
  ...accountFields,
  banner: v.nullable(text),
  background: v.nullable(text),
  about: v.nullable(text),
  accent,
  country,
  suspended_reason: v.nullable(text),
  last_play_at: v.nullable(int),
  plays: int,
  shouts: int,
  playlists: int,
  followers: int,
  following: int,
  players: int,
  sessions: int,
  apps: int,
  connections: int,
});
export const passwordReset = v.object({ token: text, expires_at: int });
export const admins = v.object({ items: v.array(v.object({ ...person, role })) });

const namedItem = v.object({ id: int, name: text });
const shoutItem = v.object({
  kind: v.picklist(["albums", "tracks"]),
  id: int,
  title: text,
  artist: namedItem,
});
export const shared = v.object({
  artists: v.array(namedItem),
  total: int,
  suggestion: v.nullable(v.object({ id: int, title: text, artist: namedItem, plays: int })),
});

export const eras = v.object({
  items: v.array(
    v.object({
      id: int,
      title: text,
      note: v.nullable(text),
      from: text,
      to: v.nullable(text),
      color: v.nullable(color),
      banner: v.nullable(text),
      plays: int,
      albums: v.array(v.object({ id: int, title: text, artist: namedItem })),
    }),
  ),
});
export const added = v.object({ id: int });

/** Latest first. `next` is how many plays the next one takes. */
export const milestones = v.object({
  items: v.array(
    v.object({
      plays: int,
      listened_at: int,
      artist: namedItem,
      track: v.object({ id: int, title: text }),
      album: v.nullable(v.object({ id: int, title: text })),
    }),
  ),
  next: int,
});
export type Milestone = v.InferOutput<typeof milestones>["items"][number];

export const badges = v.object({
  items: v.array(
    v.object({
      kind: v.picklist([
        "developer",
        "beta",
        "early",
        "streak",
        "devoted",
        "plays",
        "artists",
        "countries",
      ]),
      value: int,
      artist: v.nullable(namedItem),
      shown: v.boolean(),
    }),
  ),
});

export const adminShouts = v.object({
  items: v.array(
    v.object({
      id: int,
      author: v.object(person),
      profile: v.object(person),
      body: text,
      item: v.nullable(shoutItem),
      created_at: int,
    }),
  ),
  next: v.nullable(int),
});
export const adminPlaylists = v.object({
  items: v.array(
    v.object({
      id: int,
      title: text,
      description: v.nullable(text),
      owner: v.object(person),
      tracks: int,
      created_at: int,
    }),
  ),
  next: v.nullable(int),
});
export const adminApps = v.object({
  items: v.array(
    v.object({ id: int, name: text, owner: v.object(person), users: int, created_at: int }),
  ),
  next: v.nullable(int),
});

const otherNames = v.array(v.object({ id: v.null(), name: text }));
export const adminItem = {
  artists: v.object({
    id: int,
    name: text,
    mbid: v.nullable(text),
    country: v.nullable(text),
    genres: v.array(text),
    fixed: v.boolean(),
    state: text,
    plays: int,
    has_picture: v.boolean(),
    /** Artists that were merged into this one. */
    other_names: v.array(named),
  }),
  albums: v.object({
    id: int,
    title: text,
    artist: named,
    mbid: v.nullable(text),
    release_year: v.nullable(int),
    fixed: v.boolean(),
    plays: int,
    has_picture: v.boolean(),
    other_names: otherNames,
  }),
  tracks: v.object({
    id: int,
    title: text,
    artist: named,
    mbid: v.nullable(text),
    release_year: v.nullable(int),
    duration_ms: v.nullable(int),
    genres: v.array(text),
    fixed: v.boolean(),
    state: text,
    plays: int,
    /** What it was played from, most played first. */
    albums: v.array(v.object({ id: int, title: text })),
    other_names: otherNames,
  }),
};

/** What each art source has for an item. The images are Base64. */
export const pictures = v.object({
  items: v.array(v.object({ source: text, type: text, image: text })),
});

export const setting = v.variant("type", [
  v.object({ key: text, type: v.literal("switch"), value: v.boolean(), default: v.boolean() }),
  v.object({
    key: text,
    type: v.literal("number"),
    value: int,
    default: int,
    min: v.nullish(int),
    max: v.nullish(int),
  }),
  v.object({
    key: text,
    type: v.literal("text"),
    value: text,
    default: text,
    /** In characters. */
    max: v.nullish(int),
  }),
  v.object({ key: text, type: v.literal("color"), value: text, default: text }),
  v.object({
    key: text,
    type: v.literal("choice"),
    value: text,
    default: text,
    choices: v.array(text),
  }),
]);
export const settings = v.object({ items: v.array(setting) });

export const adminLog = v.object({
  items: v.array(
    v.object({
      id: int,
      at: int,
      admin: text,
      action: text,
      target: v.nullable(text),
      detail: v.nullable(text),
    }),
  ),
  next: v.nullable(int),
});

const tokenFields = {
  id: int,
  kind: v.picklist(["api", "lastfm"]),
  name: v.nullable(text),
  created_at: int,
};
export const tokens = v.object({ tokens: v.array(v.object(tokenFields)) });
export const createdToken = v.object({ ...tokenFields, token: text });

export const connections = v.object({
  services: v.array(
    v.object({
      service: text,
      available: v.boolean(),
      redirect_uri: v.nullable(text),
      can_scrobble: v.boolean(),
      connection: v.nullable(
        v.object({
          account_name: text,
          account_url: v.nullable(text),
          client_id: text,
          shown: v.boolean(),
          scrobbles: v.boolean(),
          expired: v.boolean(),
          checked_at: v.nullable(int),
        }),
      ),
    }),
  ),
});

export const nowPlaying = v.object({
  artist: named,
  track: titled,
  album: v.nullable(titled),
  client: v.nullable(text),
  started_at: int,
  cover: v.nullable(text),
});

export const profile = v.object({
  ...person,
  /** Null for the standard one. */
  layout: v.nullable(
    v.array(
      v.object({
        type: text,
        width: text,
        visibility: v.optional(v.picklist(["everyone", "me"]), "everyone"),
      }),
    ),
  ),
  banner: v.nullable(text),
  background: v.nullable(text),
  background_blur: v.boolean(),
  /** As it was typed. Only `renderAbout` makes it fit to show. */
  about: v.nullable(text),
  /** What this site does not know yet looks as usual. */
  theme: v.object({
    font: v.fallback(
      v.union([v.picklist(["standard", "serif", "mono"]), v.pipe(text, v.regex(fontName))]),
      "standard",
    ),
    corners: v.fallback(v.picklist(["standard", "square", "round"]), "standard"),
    texture: v.fallback(v.picklist(["none", "dots", "lines", "grain"]), "none"),
    cards: v.fallback(v.picklist(["standard", "glass", "outline"]), "standard"),
    by: v.nullable(text),
  }),
  accent_color: v.nullable(color),
  accent_from: v.nullable(v.picklist(["cover", "week"])),
  country,
  widget,
  connections: v.array(v.object({ service: text, name: text, url: v.nullable(text) })),
  created_at: int,
  /** Missing without a play. */
  first_play_at: v.optional(int),
  ...totals,
  followers: int,
  following: int,
  you: v.nullable(v.object({ follows: v.boolean(), followed_by: v.boolean() })),
  now_playing: v.nullable(nowPlaying),
  /** Null also for whoever may not see what plays. */
  last_played: v.nullable(nowPlaying),
});

export const followed = v.object({
  items: v.array(v.object({ ...person, followed_at: int })),
  next: v.nullable(int),
});
export const followingActivity = v.object({
  items: v.array(
    v.object({
      ...person,
      now_playing: v.nullable(nowPlaying),
      last_play: v.nullable(
        v.object({ artist: named, track: titled, album: v.nullable(titled), listened_at: int }),
      ),
    }),
  ),
});

const pinned = { id: int, title: text, artist: named, note: v.nullable(text) };
export const pins = v.object({
  albums: v.array(v.object(pinned)),
  track: v.nullable(v.object({ ...pinned, plays: int, first_at: v.nullable(int) })),
});
export type Pins = v.InferOutput<typeof pins>;

const playlistFields = {
  id: int,
  title: text,
  description: v.nullable(text),
  is_private: v.boolean(),
  owner: v.object(person),
  updated_at: int,
};
export const playlistSummaries = v.object({
  items: v.array(
    v.object({
      ...playlistFields,
      tracks: int,
      artists: v.array(int),
      has: v.nullable(v.boolean()),
    }),
  ),
});
export const playlist = v.object({
  ...playlistFields,
  members: v.array(v.object(person)),
  your_role: v.nullable(v.picklist(["owner", "member"])),
  invite: v.nullable(text),
  created_at: int,
  tracks: v.array(
    v.object({
      ...titled.entries,
      artist: named,
      duration_ms: v.nullable(int),
      added_at: int,
      added_by: v.nullable(v.object(person)),
    }),
  ),
});
export const created = v.object({ id: int });
export const invitation = v.object({ invite: text });

export const scrobble = v.object({
  id: int,
  listened_at: int,
  artist: named,
  track: v.object({ id: int, title: text, loved: v.boolean() }),
  album: v.nullable(titled),
  client: v.nullable(text),
  source: v.picklist(["native", "listenbrainz", "lastfm", "import", "connection"]),
  cover: v.nullable(text),
});
export const history = v.object({ scrobbles: v.array(scrobble), next: v.nullable(text) });

export const summary = v.object({
  ...totals,
  artists: int,
  albums: int,
  tracks: int,
  first_at: v.nullable(int),
  last_at: v.nullable(int),
  longest_streak_days: int,
  current_streak_days: int,
});

export const activity = v.array(v.object({ bucket: v.union([text, int]), ...totals }));

export const top = v.object({
  items: v.array(
    v.object({
      id: v.optional(int),
      name: text,
      artist: v.optional(text),
      album: trackAlbum,
      ...totals,
    }),
  ),
});

export const chart = v.object({
  items: v.array(v.object({ ...playRow.entries, artist: v.optional(text) })),
});
export const artistTop = v.object({
  items: v.array(v.object({ ...playRow.entries, album: trackAlbum })),
});
export const albumTracks = v.object({
  items: v.array(
    v.object({
      id: int,
      title: text,
      artist: named,
      duration_ms: v.nullable(int),
      plays: int,
      listeners: int,
    }),
  ),
});
export const listeners = v.object({ items: v.array(v.object({ ...person, plays: int })) });
export const itemActivity = v.object({ items: v.array(v.object({ bucket: text, plays: int })) });
export const userSearch = v.object({
  users: v.array(v.object({ ...person, created_at: int })),
});

const genre = v.object({ id: int, name: text, votes: int });
const you = v.nullable(
  v.object({ plays: int, first_at: v.nullable(int), last_at: v.nullable(int), loved: v.boolean() }),
);
const detail = { mbid: v.nullable(text), genres: v.array(genre), plays: int, listeners: int, you };

export const artist = v.object({ id: int, name: text, country: v.nullable(text), ...detail });
export const album = v.object({
  id: int,
  title: text,
  artist: named,
  release_year: v.nullable(int),
  ...detail,
});
export const track = v.object({
  id: int,
  title: text,
  artist: named,
  album: trackAlbum,
  duration_ms: v.nullable(int),
  release_year: v.nullable(int),
  ...detail,
});

const found = v.object({ id: int, name: text, artist: v.optional(named), mbid: v.optional(text) });
export const search = v.object({
  artists: v.optional(v.array(found)),
  albums: v.optional(v.array(found)),
  tracks: v.optional(v.array(found)),
  similar: v.optional(v.boolean()),
});

export const genres = v.object({ genres: v.array(named) });
export const genrePage = v.object({
  id: int,
  name: text,
  top_artists: v.array(v.object({ id: int, name: text, plays: int })),
  related: v.array(v.object({ id: int, name: text, score: v.number() })),
});

export const neighbours = v.array(
  v.object({
    ...person,
    shared_taste: v.number(),
    shared_artists: v.array(text),
    shared_genres: v.array(text),
  }),
);
export const similarity = v.object({ username: text, shared_taste: v.nullable(v.number()) });
export const recommendations = v.object({
  status: v.picklist(["ready", "not_enough_data"]),
  items: v.array(
    v.object({
      item: v.object({ id: int, name: text, artist: v.optional(text) }),
      score: v.number(),
      because_genres: v.array(text),
    }),
  ),
});

export const loves = v.object({
  items: v.array(v.object({ id: int, name: text, artist: v.nullable(text), loved_at: int })),
  next: v.nullable(text),
});

export const shout = v.object({
  id: int,
  author: v.object(person),
  body: text,
  item: v.nullable(shoutItem),
  created_at: int,
});
export const shouts = v.object({ items: v.array(shout), next: v.nullable(int) });

const correctionName = v.object({ artist: text, title: v.optional(v.nullable(text)) });
export const correction = v.object({
  id: int,
  kind: v.picklist(["artists", "albums", "tracks"]),
  from: correctionName,
  to: correctionName,
});
export const corrections = v.object({ corrections: v.array(correction) });

export const fileImport = v.object({
  id: int,
  created_at: int,
  finished_at: v.nullable(int),
  total: int,
  accepted: int,
  duplicates: int,
  ignored: int,
});
export const imports = v.object({ imports: v.array(fileImport) });
export const deleted = v.object({ deleted: int });
export const batch = v.object({ results: v.array(text) });

export const app = v.object({
  id: int,
  client_id: text,
  name: text,
  redirect_uris: v.array(text),
  created_at: int,
});
export const apps = v.object({ apps: v.array(app) });
export const aboutApp = v.object({ name: text, owner: text });
export const redirectTo = v.object({ redirect_to: text });
export const device = v.object({ name: text, owner: text, scope: text });
export const authorizations = v.object({
  authorizations: v.array(
    v.object({ client_id: text, name: text, owner: text, scope: text, created_at: int }),
  ),
});

export type User = v.InferOutput<typeof me>;
export type Widget = v.InferOutput<typeof widget>;
export type Playlist = v.InferOutput<typeof playlist>;
export type PlaylistSummary = v.InferOutput<typeof playlistSummaries>["items"][number];
export type FollowedActivity = v.InferOutput<typeof followingActivity>["items"][number];
export type Era = v.InferOutput<typeof eras>["items"][number];
export type Badge = v.InferOutput<typeof badges>["items"][number];
export type ShoutItem = v.InferOutput<typeof shoutItem>;
export type Shared = v.InferOutput<typeof shared>;
export type Shout = v.InferOutput<typeof shout>;
export type NowPlaying = v.InferOutput<typeof nowPlaying>;
export type Profile = v.InferOutput<typeof profile>;
export type Scrobble = v.InferOutput<typeof scrobble>;
export type Summary = v.InferOutput<typeof summary>;
export type Bucket = v.InferOutput<typeof activity>[number];
export type TopItem = v.InferOutput<typeof top>["items"][number];
export type Import = v.InferOutput<typeof fileImport>;
export type Correction = v.InferOutput<typeof correction>;
export type Role = v.InferOutput<typeof role>;
export type Site = v.InferOutput<typeof site>;
export type AdminUser = v.InferOutput<typeof adminUser>;
export type Setting = v.InferOutput<typeof setting>;
export type LogEntry = v.InferOutput<typeof adminLog>["items"][number];
export type AdminItem = v.InferOutput<(typeof adminItem)[keyof typeof adminItem]>;
