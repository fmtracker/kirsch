/** Fills a local femme with three listeners. Running it twice adds nothing. */
const base = new URL(process.env.FEMME_API_URL ?? "http://127.0.0.1:5882");
if (base.hostname !== "localhost" && base.hostname !== "127.0.0.1") {
  throw new Error(`seed only writes to a femme on this machine, not ${base.hostname}`);
}

export const password = "fmtracker-dev";

const library: [artist: string, album: string, tracks: string[]][] = [
  ["Portishead", "Dummy", ["Mysterons", "Sour Times", "Strangers", "Roads", "Glory Box"]],
  ["Björk", "Homogenic", ["Hunter", "Jóga", "Bachelorette", "All Neon Like"]],
  [
    "Boards of Canada",
    "Music Has the Right to Children",
    ["Roygbiv", "Aquarius", "Telephasic Workshop"],
  ],
  ["Aphex Twin", "Selected Ambient Works 85-92", ["Xtal", "Tha", "Pulsewidth", "Ageispolis"]],
  ["Massive Attack", "Mezzanine", ["Angel", "Teardrop", "Inertia Creeps"]],
  ["Stereolab", "Dots and Loops", ["Brakhage", "Miss Modular", "Refractions in the Plastic Pulse"]],
  [
    "Cocteau Twins",
    "Heaven or Las Vegas",
    ["Cherry-Coloured Funk", "Pitch the Baby", "Iceblink Luck"],
  ],
  ["Burial", "Untrue", ["Archangel", "Near Dark", "Ghost Hardware"]],
  ["Slowdive", "Souvlaki", ["Alison", "Machine Gun", "When the Sun Hits"]],
  ["Radiohead", "In Rainbows", ["15 Step", "Nude", "Reckoner", "Jigsaw Falling into Place"]],
  ["Talk Talk", "Spirit of Eden", ["The Rainbow", "Eden", "Desire"]],
  ["Broadcast", "Tender Buttons", ["I Found the F", "Black Cat", "Tears in the Typing Pool"]],
];

async function call(
  method: string,
  path: string,
  token?: string,
  body?: unknown,
  allow: number[] = [],
) {
  const response = await fetch(new URL(path, base), {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(body !== undefined && { "content-type": "application/json" }),
    },
    body: body === undefined ? null : JSON.stringify(body),
  });
  if (!response.ok && !allow.includes(response.status)) {
    throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  }
  return response;
}

async function signIn(username: string): Promise<string> {
  const credentials = { username, password };
  let response = await call("POST", "/v1/auth/login", undefined, credentials, [401]);
  if (response.status === 401)
    response = await call("POST", "/v1/auth/register", undefined, credentials);
  return ((await response.json()) as { token: string }).token;
}

/** A fixed sequence, so every run sends the same plays. */
function random(seed: number) {
  return () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
}

async function seed(username: string, taste: number) {
  const token = await signIn(username);
  const { created_at } = (await (await call("GET", `/v1/users/${username}`, token)).json()) as {
    created_at: number;
  };
  const next = random(taste);
  // 400 plays over the 60 days before the account was made.
  const plays = Array.from({ length: 400 }, (_, i) => {
    // Squared, so that some artists are clearly ahead.
    const [artist, album, tracks] =
      library[(Math.floor(next() ** 2 * library.length) + taste) % library.length]!;
    const title = tracks[Math.floor(next() * tracks.length)]!;
    return {
      artist,
      album,
      title,
      listened_at: created_at - 600 - i * 12_900 - Math.floor(next() * 3600),
      // Real histories often lack lengths.
      duration_ms: i % 3 === 0 ? null : 180_000 + Math.floor(next() * 120_000),
      client: "seed",
    };
  });
  for (let at = 0; at < plays.length; at += 50) {
    await call("POST", "/v1/scrobbles", token, { scrobbles: plays.slice(at, at + 50) });
  }

  const found = (await (
    await call("GET", `/v1/users/${username}/scrobbles?limit=8`, token)
  ).json()) as {
    scrobbles: { artist: { id: number }; track: { id: number }; album: { id: number } | null }[];
  };
  for (const [i, play] of found.scrobbles.entries()) {
    const [kind, id] =
      i % 3 === 0
        ? ["tracks", play.track.id]
        : i % 3 === 1
          ? ["artists", play.artist.id]
          : ["albums", play.album?.id];
    if (id) await call("PUT", `/v1/me/loves/${kind}/${id}`, token);
  }
  return token;
}

const ada = await seed("ada", 1);
await seed("grace", 3);
const pia = await seed("pia", 5);
await call("PATCH", "/v1/me", pia, { is_private: true });

const { corrections } = (await (await call("GET", "/v1/me/corrections", ada)).json()) as {
  corrections: unknown[];
};
if (corrections.length === 0) {
  await call("POST", "/v1/me/corrections", ada, {
    kind: "artists",
    from: { artist: "Portis Head" },
    to: { artist: "Portishead" },
  });
}
process.stdout.write("seeded ada, grace and pia (private), password fmtracker-dev\n");
