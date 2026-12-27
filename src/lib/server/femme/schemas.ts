/** femme's answers, as in its openapi.yaml. Parsing them is what catches drift. */
import * as v from "valibot";

const int = v.pipe(v.number(), v.integer());
const text = v.string();
/** Goes into styles and drawings as it is. */
const color = v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/));
const named = v.object({ id: int, name: text });
const titled = v.object({ id: int, title: text });
const playRow = v.object({ id: int, name: text, plays: int, listeners: int });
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

export const user = v.object({
  ...person,
  banner: v.nullable(text),
  accent: v.nullable(v.union([v.literal("banner"), color])),
  banner_color: v.nullable(color),
  country,
  widget: v.object({ ...widgetFields, visibility: v.picklist(["everyone", "me"]) }),
  is_private: v.boolean(),
  is_admin: v.boolean(),
  created_at: int,
});
export const session = v.object({ token: text, user });

export const adminOverview = v.object({
  users: int,
  new_users: int,
  active_users: int,
  listening_now: int,
  plays_day: int,
  plays_week: int,
  lookups_waiting: int,
  imports_waiting: int,
});
export const admins = v.object({ items: v.array(v.object(person)) });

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
  banner: v.nullable(text),
  /** As it was typed. Only `renderAbout` makes it fit to show. */
  about: v.nullable(text),
  accent_color: v.nullable(color),
  country,
  widget,
  connections: v.array(v.object({ service: text, name: text, url: v.nullable(text) })),
  created_at: int,
  ...totals,
  followers: int,
  following: int,
  you: v.nullable(v.object({ follows: v.boolean(), followed_by: v.boolean() })),
  now_playing: v.nullable(nowPlaying),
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
    v.object({ id: v.optional(int), name: text, artist: v.optional(text), ...totals }),
  ),
});

export const chart = v.object({
  items: v.array(v.object({ ...playRow.entries, artist: v.optional(text) })),
});
export const artistTop = v.object({ items: v.array(playRow) });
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
  duration_ms: v.nullable(int),
  release_year: v.nullable(int),
  ...detail,
});

const found = v.object({ id: int, name: text, artist: v.optional(named), mbid: v.optional(text) });
export const search = v.object({
  artists: v.optional(v.array(found)),
  albums: v.optional(v.array(found)),
  tracks: v.optional(v.array(found)),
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

export const shout = v.object({ id: int, author: v.object(person), body: text, created_at: int });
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

export type User = v.InferOutput<typeof user>;
export type Widget = v.InferOutput<typeof widget>;
export type Playlist = v.InferOutput<typeof playlist>;
export type PlaylistSummary = v.InferOutput<typeof playlistSummaries>["items"][number];
export type FollowedActivity = v.InferOutput<typeof followingActivity>["items"][number];
export type Shout = v.InferOutput<typeof shout>;
export type NowPlaying = v.InferOutput<typeof nowPlaying>;
export type Profile = v.InferOutput<typeof profile>;
export type Scrobble = v.InferOutput<typeof scrobble>;
export type Summary = v.InferOutput<typeof summary>;
export type Bucket = v.InferOutput<typeof activity>[number];
export type TopItem = v.InferOutput<typeof top>["items"][number];
export type Import = v.InferOutput<typeof fileImport>;
export type Correction = v.InferOutput<typeof correction>;
