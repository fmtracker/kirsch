/** femme's API, one method per route. Pages never talk to femme any other way. */
import * as v from "valibot";
import type { PictureKind } from "#lib/picture.ts";
import * as s from "./schemas.ts";

type Pin = { id: number; note: string | null };

/** What someone says about an era of their history. The days are such as 2026-03-29. */
type EraChange = {
  title: string;
  from: string;
  to: string | null;
  note: string | null;
  color: string | null;
};

export class FemmeError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfter: number | null;

  constructor(status: number, code: string, message: string, retryAfter: number | null = null) {
    super(message);
    this.name = "FemmeError";
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export type Item = "artists" | "albums" | "tracks";
/** Items that have a picture of their own. */
export type Pictured = "artists" | "albums";
export type TopKind = Item | "genres" | "countries" | "years";
export type BucketKind = "day" | "week" | "month" | "hour_of_day" | "weekday";
export type Range = { from?: number | undefined; to?: number | undefined; tz?: string | undefined };

type Query = Record<string, string | number | undefined>;
type Listed = { q?: string | undefined; before?: number | undefined; limit?: number };
type Options = {
  query?: Query;
  json?: unknown;
  body?: BodyInit;
  headers?: Record<string, string>;
  /** Others wait for the same answer, so it is read to the end when this visitor leaves. */
  shared?: boolean;
};

export type Femme = ReturnType<typeof createFemme>;

export function createFemme(options: {
  baseUrl: string;
  token: string | null;
  address: string;
  timeout?: number;
  /** Aborted when the visitor leaves, which ends what is being read for them. */
  signal?: AbortSignal;
}) {
  const { baseUrl, token, address, timeout = 10_000, signal: visitor } = options;

  function url(path: string, query: Query = {}): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    const search = params.toString();
    return search ? `${baseUrl}${path}?${search}` : `${baseUrl}${path}`;
  }

  async function send(
    method: string,
    path: string,
    init: Options,
    signal: AbortSignal | undefined,
  ) {
    const headers = new Headers(init.headers);
    // femme counts its limits by this, so visitors do not share this server's one.
    headers.set("x-forwarded-for", address);
    if (token) headers.set("authorization", `Bearer ${token}`);
    let body = init.body;
    if (init.json !== undefined) {
      headers.set("content-type", "application/json");
      body = JSON.stringify(init.json);
    }
    try {
      return await fetch(url(path, init.query), {
        method,
        headers,
        body: body ?? null,
        redirect: "manual",
        signal: signal ?? null,
      });
    } catch {
      // Also when the visitor left, who sees none of it.
      throw new FemmeError(503, "unavailable", "femme is not answering");
    }
  }

  async function failure(response: Response): Promise<FemmeError> {
    const parsed = v.safeParse(s.apiError, await response.json().catch(() => null));
    const retry = Number(response.headers.get("retry-after") ?? "");
    const { code, message } = parsed.success
      ? parsed.output.error
      : { code: "bad_response", message: "femme answered with an error it could not explain" };
    return new FemmeError(response.status, code, message, retry > 0 ? retry : null);
  }

  /** A route that answers nothing on success. */
  async function call(method: string, path: string, init: Options = {}): Promise<Response> {
    const late = AbortSignal.timeout(timeout);
    const ends = visitor && method === "GET" && !init.shared;
    const response = await send(method, path, init, ends ? AbortSignal.any([visitor, late]) : late);
    if (!response.ok) throw await failure(response);
    return response;
  }

  async function read<const Schema extends v.GenericSchema>(
    schema: Schema,
    method: string,
    path: string,
    init: Options = {},
  ): Promise<v.InferOutput<Schema>> {
    const response = await call(method, path, init);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new FemmeError(503, "unavailable", "femme stopped answering");
    }
    const parsed = v.safeParse(schema, body);
    if (parsed.success) return parsed.output;
    // Paths only: the values are somebody's listening.
    console.error(
      `femme answered ${path} in an unknown shape: ${parsed.issues.map((issue) => v.getDotPath(issue)).join(", ")}`,
    );
    throw new FemmeError(502, "bad_response", "femme answered in an unknown shape");
  }

  const done = async (method: string, path: string, init?: Options) => {
    await call(method, path, init);
  };
  const user = (username: string) => `/v1/users/${encodeURIComponent(username)}`;
  const account = (username: string) => `/v1/admin/users/${encodeURIComponent(username)}`;
  const connection = (service: string) => `/v1/me/connections/${encodeURIComponent(service)}`;

  return {
    register: (json: { username: string; password: string }) =>
      read(s.session, "POST", "/v1/auth/register", { json }),
    login: (json: { username: string; password: string }) =>
      read(s.session, "POST", "/v1/auth/login", { json }),
    logout: () => done("POST", "/v1/auth/logout"),
    resetPassword: (token: string, new_password: string) =>
      done("POST", "/v1/auth/reset", { json: { token, new_password } }),
    getSite: () => read(s.site, "GET", "/v1/site"),

    getMe: () => read(s.me, "GET", "/v1/me"),
    updateMe: (json: {
      is_private?: boolean;
      username?: string;
      display_name?: string;
      about?: string;
      /** `default`, `banner` or a colour. */
      accent?: string;
      banner_color?: string;
      background_blur?: boolean;
      /** Empty for none. */
      country?: string;
      widget?: Record<string, string | boolean>;
      theme?: { font: string; corners: string; texture: string; cards: string };
      /** Empty for the standard one. */
      layout?: { type: string; width: string; visibility: "everyone" | "me" }[];
    }) => read(s.user, "PATCH", "/v1/me", { json }),
    copyTheme: (from: string) => done("PUT", "/v1/me/theme", { json: { from } }),
    setPicture: (kind: PictureKind, body: Uint8Array<ArrayBuffer>) =>
      done("PUT", `/v1/me/${kind}`, { body }),
    removePicture: (kind: PictureKind) => done("DELETE", `/v1/me/${kind}`),
    deleteMe: (json: { password: string }) => done("DELETE", "/v1/me", { json }),
    changePassword: (json: { current_password: string; new_password: string }) =>
      done("POST", "/v1/me/password", { json }),
    listTokens: () => read(s.tokens, "GET", "/v1/me/tokens"),
    createToken: (json: { name: string }) =>
      read(s.createdToken, "POST", "/v1/me/tokens", { json }),
    deleteToken: (id: number) => done("DELETE", `/v1/me/tokens/${id}`),
    listConnections: () => read(s.connections, "GET", "/v1/me/connections"),
    startConnection: (service: string, json: { client_id: string }) =>
      read(s.redirectTo, "POST", `${connection(service)}/authorize`, { json }),
    finishConnection: (service: string, json: { code: string; state: string }) =>
      done("POST", connection(service), { json }),
    changeConnection: (service: string, json: { shown?: boolean; scrobbles?: boolean }) =>
      done("PATCH", connection(service), { json }),
    deleteConnection: (service: string) => done("DELETE", connection(service)),
    approveLastfm: (json: { token: string }) => done("POST", "/v1/me/lastfm/approve", { json }),
    authorizeLastfmCallback: (json: { callback: string; api_key: string }) =>
      read(s.redirectTo, "POST", "/v1/me/lastfm/authorize", { json }),
    neighbours: () => read(s.neighbours, "GET", "/v1/me/neighbours"),
    recommendations: (kind: "artists" | "tracks", limit: number) =>
      read(s.recommendations, "GET", "/v1/me/recommendations", { query: { kind, limit } }),

    submitScrobbles: (scrobbles: Record<string, unknown>[]) =>
      read(s.batch, "POST", "/v1/scrobbles", { json: { scrobbles } }),
    deleteScrobbles: (query: {
      artist?: number;
      album?: number;
      track?: number;
      source?: "import";
    }) => read(s.deleted, "DELETE", "/v1/scrobbles", { query }),
    editScrobble: (id: number, json: Record<string, string>) =>
      done("PATCH", `/v1/scrobbles/${id}`, { json }),
    deleteScrobble: (id: number) => done("DELETE", `/v1/scrobbles/${id}`),

    searchUsers: (q: string, limit: number) =>
      read(s.userSearch, "GET", "/v1/users", { query: { q, limit } }),
    getProfile: (username: string) => read(s.profile, "GET", user(username)),
    history: (
      username: string,
      query: {
        limit?: number;
        before?: string | undefined;
        from?: number | undefined;
        to?: number | undefined;
      } = {},
    ) => read(s.history, "GET", `${user(username)}/scrobbles`, { query }),
    summary: (username: string, range: Range = {}) =>
      read(s.summary, "GET", `${user(username)}/stats/summary`, { query: range }),
    activity: (username: string, bucket: BucketKind, range: Range = {}) =>
      read(s.activity, "GET", `${user(username)}/stats/activity`, { query: { ...range, bucket } }),
    top: (
      username: string,
      kind: TopKind,
      range: Range & { limit?: number; offset?: number; artist?: number | undefined } = {},
    ) => read(s.top, "GET", `${user(username)}/top/${kind}`, { query: range }),
    similarity: (username: string) => read(s.similarity, "GET", `${user(username)}/similarity`),
    shared: (username: string) => read(s.shared, "GET", `${user(username)}/shared`),
    listShouts: (username: string, query: { limit: number; before?: number | undefined }) =>
      read(s.shouts, "GET", `${user(username)}/shouts`, { query }),
    shout: (
      username: string,
      json: { body: string; item: { kind: "albums" | "tracks"; id: number } | null },
    ) => read(s.shout, "POST", `${user(username)}/shouts`, { json }),
    eras: (username: string, tz: string) =>
      read(s.eras, "GET", `${user(username)}/eras`, { query: { tz } }),
    addEra: (json: EraChange) => read(s.added, "POST", "/v1/me/eras", { json }),
    changeEra: (id: number, json: EraChange) => done("PUT", `/v1/me/eras/${id}`, { json }),
    deleteEra: (id: number) => done("DELETE", `/v1/me/eras/${id}`),
    setEraBanner: (id: number, body: Uint8Array<ArrayBuffer>) =>
      done("PUT", `/v1/me/eras/${id}/banner`, { body }),
    removeEraBanner: (id: number) => done("DELETE", `/v1/me/eras/${id}/banner`),
    milestones: (username: string) =>
      read(s.milestones, "GET", `${user(username)}/milestones`, { shared: true }),
    badges: (username: string) => read(s.badges, "GET", `${user(username)}/badges`),
    showBadges: (shown: string[]) => done("PUT", "/v1/me/badges", { json: { shown } }),
    pins: (username: string) => read(s.pins, "GET", `${user(username)}/pins`),
    setPins: (json: { albums: Pin[]; track: Pin | null }) => done("PUT", "/v1/me/pins", { json }),
    deleteShout: (id: number) => done("DELETE", `/v1/shouts/${id}`),
    follow: (username: string) => done("PUT", `/v1/me/following/${encodeURIComponent(username)}`),
    unfollow: (username: string) =>
      done("DELETE", `/v1/me/following/${encodeURIComponent(username)}`),
    followingActivity: (limit: number) =>
      read(s.followingActivity, "GET", "/v1/me/following/activity", { query: { limit } }),
    listFollows: (
      username: string,
      side: "followers" | "following",
      query: { limit: number; before?: number | undefined },
    ) => read(s.followed, "GET", `${user(username)}/${side}`, { query }),

    listPlaylists: (username: string) =>
      read(s.playlistSummaries, "GET", `${user(username)}/playlists`),
    /** Those the user may change, and whether each has the track. */
    myPlaylists: (track: number) =>
      read(s.playlistSummaries, "GET", "/v1/me/playlists", { query: { track } }),
    createPlaylist: (json: { title: string; description: string; is_private: boolean }) =>
      read(s.created, "POST", "/v1/me/playlists", { json }),
    getPlaylist: (id: number, invite?: string) =>
      read(s.playlist, "GET", `/v1/playlists/${id}`, { query: { invite } }),
    updatePlaylist: (
      id: number,
      json: { title: string; description: string; is_private: boolean },
    ) => done("PATCH", `/v1/playlists/${id}`, { json }),
    deletePlaylist: (id: number) => done("DELETE", `/v1/playlists/${id}`),
    addToPlaylist: (id: number, track: number) =>
      done("PUT", `/v1/playlists/${id}/tracks/${track}`),
    moveInPlaylist: (id: number, track: number, position: number) =>
      done("PATCH", `/v1/playlists/${id}/tracks/${track}`, { json: { position } }),
    removeFromPlaylist: (id: number, track: number) =>
      done("DELETE", `/v1/playlists/${id}/tracks/${track}`),
    inviteToPlaylist: (id: number) => read(s.invitation, "POST", `/v1/playlists/${id}/invite`),
    closeInvitation: (id: number) => done("DELETE", `/v1/playlists/${id}/invite`),
    joinPlaylist: (id: number, invite: string) =>
      done("POST", `/v1/playlists/${id}/members`, { json: { invite } }),
    removeMember: (id: number, username: string) =>
      done("DELETE", `/v1/playlists/${id}/members/${encodeURIComponent(username)}`),

    listLoves: (
      username: string,
      kind: Item,
      query: { limit?: number; before?: string | undefined } = {},
    ) => read(s.loves, "GET", `${user(username)}/loves`, { query: { ...query, kind } }),

    love: (kind: Item, id: number) => done("PUT", `/v1/me/loves/${kind}/${id}`),
    unlove: (kind: Item, id: number) => done("DELETE", `/v1/me/loves/${kind}/${id}`),

    listCorrections: () => read(s.corrections, "GET", "/v1/me/corrections"),
    addCorrection: (json: {
      kind: Item;
      from: { artist: string; title?: string };
      to: { artist: string; title?: string };
    }) => read(s.correction, "POST", "/v1/me/corrections", { json }),
    deleteCorrection: (id: number) => done("DELETE", `/v1/me/corrections/${id}`),

    listImports: () => read(s.imports, "GET", "/v1/me/imports"),
    startImport: async (body: Uint8Array<ArrayBuffer>) => {
      // A large file needs longer than a page does.
      const response = await send("POST", "/v1/me/imports", { body }, AbortSignal.timeout(120_000));
      if (!response.ok) throw await failure(response);
      return v.parse(s.fileImport, await response.json());
    },
    stopImport: (id: number) => done("DELETE", `/v1/me/imports/${id}`),

    setCover: (track: number, body: Uint8Array<ArrayBuffer>) =>
      done("PUT", `/v1/me/covers/${track}`, { body }),
    removeCover: (track: number) => done("DELETE", `/v1/me/covers/${track}`),

    listApps: () => read(s.apps, "GET", "/v1/me/apps"),
    createApp: (json: { name: string; redirect_uris: string[] }) =>
      read(s.app, "POST", "/v1/me/apps", { json }),
    deleteApp: (id: number) => done("DELETE", `/v1/me/apps/${id}`),
    aboutApp: (clientId: string) =>
      read(s.aboutApp, "GET", `/v1/apps/${encodeURIComponent(clientId)}`),
    decideAuthorization: (json: {
      client_id: string;
      redirect_uri: string;
      scope: string;
      state: string | undefined;
      code_challenge: string;
      approve: boolean;
    }) => read(s.redirectTo, "POST", "/v1/me/oauth/authorize", { json }),
    showDevice: (userCode: string) =>
      read(s.device, "GET", `/v1/me/oauth/device/${encodeURIComponent(userCode)}`),
    decideDevice: (json: { user_code: string; approve: boolean }) =>
      done("POST", "/v1/me/oauth/device", { json }),
    listAuthorizations: () => read(s.authorizations, "GET", "/v1/me/authorizations"),
    deleteAuthorization: (clientId: string) =>
      done("DELETE", `/v1/me/authorizations/${encodeURIComponent(clientId)}`),

    findArtist: (name: string) => read(s.artist, "GET", "/v1/artists", { query: { name } }),
    getArtist: (id: number) => read(s.artist, "GET", `/v1/artists/${id}`),
    getAlbum: (id: number) => read(s.album, "GET", `/v1/albums/${id}`),
    getTrack: (id: number) => read(s.track, "GET", `/v1/tracks/${id}`),
    search: (q: string, query: { kind?: Item | undefined; limit: number }) =>
      read(s.search, "GET", "/v1/search", { query: { ...query, q } }),
    listGenres: (query: { q?: string; limit: number; offset: number }) =>
      read(s.genres, "GET", "/v1/genres", { query }),
    getGenre: (id: number) => read(s.genrePage, "GET", `/v1/genres/${id}`),

    chart: (kind: Item, query: { days: number; limit: number; offset?: number }) =>
      read(s.chart, "GET", `/v1/charts/${kind}`, { query, shared: true }),
    artistTop: (id: number, kind: "tracks" | "albums", limit: number) =>
      read(s.artistTop, "GET", `/v1/artists/${id}/top/${kind}`, { query: { limit } }),
    albumTracks: (id: number) => read(s.albumTracks, "GET", `/v1/albums/${id}/tracks`),
    listeners: (kind: Item, id: number, limit: number) =>
      read(s.listeners, "GET", `/v1/${kind}/${id}/listeners`, { query: { limit } }),
    /** Everyone's plays in each of the last twelve months, oldest first. */
    itemActivity: async (kind: Item, id: number) =>
      (await read(s.itemActivity, "GET", `/v1/${kind}/${id}/activity`)).items,

    adminOverview: () => read(s.adminOverview, "GET", "/v1/admin/overview"),
    adminUsers: (query: Listed & { filter?: "all" | "suspended" | "staff" }) =>
      read(s.adminUsers, "GET", "/v1/admin/users", { query }),
    adminUser: (username: string) => read(s.adminUser, "GET", account(username)),
    /** Empty text for none, except for the accent, where that is `default`. */
    adminEditUser: (
      username: string,
      json: {
        username?: string;
        display_name?: string;
        about?: string;
        accent?: string;
        country?: string;
      },
    ) => done("PATCH", account(username), { json }),
    adminRemoveEras: (username: string) => done("DELETE", `${account(username)}/eras`),
    adminRemovePins: (username: string) => done("DELETE", `${account(username)}/pins`),
    adminRemovePicture: (username: string, kind: PictureKind) =>
      done("DELETE", `${account(username)}/${kind}`),
    suspendUser: (username: string, reason: string) =>
      done("PUT", `${account(username)}/suspension`, { json: { reason } }),
    unsuspendUser: (username: string) => done("DELETE", `${account(username)}/suspension`),
    signOutUser: (username: string) => done("POST", `${account(username)}/sign-out`),
    makeReset: (username: string) => read(s.passwordReset, "POST", `${account(username)}/reset`),
    adminDeleteUser: (username: string) => done("DELETE", account(username)),
    listAdmins: () => read(s.admins, "GET", "/v1/admin/admins"),
    setAdmin: (username: string, role: s.Role) =>
      done("PUT", `/v1/admin/admins/${encodeURIComponent(username)}`, { json: { role } }),
    removeAdmin: (username: string) =>
      done("DELETE", `/v1/admin/admins/${encodeURIComponent(username)}`),

    adminShouts: (query: Listed) => read(s.adminShouts, "GET", "/v1/admin/shouts", { query }),
    adminDeleteShout: (id: number) => done("DELETE", `/v1/admin/shouts/${id}`),
    adminPlaylists: (query: Listed) =>
      read(s.adminPlaylists, "GET", "/v1/admin/playlists", { query }),
    adminEditPlaylist: (id: number, json: { title?: string; description?: string }) =>
      done("PATCH", `/v1/admin/playlists/${id}`, { json }),
    adminDeletePlaylist: (id: number) => done("DELETE", `/v1/admin/playlists/${id}`),
    adminApps: (query: Listed) => read(s.adminApps, "GET", "/v1/admin/apps", { query }),
    adminDeleteApp: (id: number) => done("DELETE", `/v1/admin/apps/${id}`),

    adminItem: (kind: Item, id: number) =>
      read(s.adminItem[kind], "GET", `/v1/admin/${kind}/${id}`),
    /** Answers with the id it has now, as a renamed artist gets a new one. */
    adminEditItem: (
      kind: Item,
      id: number,
      json: {
        name?: string;
        title?: string;
        country?: string;
        mbid?: string;
        release_year?: number;
        duration_ms?: number;
        genres?: string[];
      },
    ) => read(s.created, "PATCH", `/v1/admin/${kind}/${id}`, { json }),
    mergeItem: (kind: Item, id: number, into: number) =>
      read(s.created, "POST", `/v1/admin/${kind}/${id}/merge`, { json: { into } }),
    splitArtist: (id: number) => done("POST", `/v1/admin/artists/${id}/split`),
    lookUpItem: (kind: "artists" | "tracks", id: number) =>
      done("POST", `/v1/admin/${kind}/${id}/lookup`),
    setItemPicture: (kind: Pictured, id: number, body: Uint8Array<ArrayBuffer>) =>
      done("PUT", `/v1/admin/${kind}/${id}/picture`, { body }),
    removeItemPicture: (kind: Pictured, id: number) =>
      done("DELETE", `/v1/admin/${kind}/${id}/picture`),
    refetchArt: () => done("POST", "/v1/admin/art/refetch"),
    findItemPictures: (kind: Pictured, id: number) =>
      read(s.pictures, "GET", `/v1/admin/${kind}/${id}/picture/sources`),
    takeItemPicture: (kind: Pictured, id: number, source: string) =>
      done("POST", `/v1/admin/${kind}/${id}/picture/sources`, { json: { source } }),

    adminSettings: () => read(s.settings, "GET", "/v1/admin/settings"),
    /** `null` goes back to the default. */
    changeSettings: (changes: Record<string, string | number | boolean | null>) =>
      done("PATCH", "/v1/admin/settings", { json: { changes } }),
    adminLog: (query: { before?: number | undefined; limit?: number }) =>
      read(s.adminLog, "GET", "/v1/admin/log", { query }),

    /** The answer as it comes, without a time limit: the event stream, the export and art. */
    stream: async (path: string, signal: AbortSignal): Promise<Response> => {
      const response = await send("GET", path, {}, signal);
      if (!response.ok) throw await failure(response);
      return response;
    },
  };
}
