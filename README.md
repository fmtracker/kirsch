# fmtracker website

The website of [fmtracker](https://fm.elisiei.cc): profiles, charts, discovery, settings and the
sign-in pages for apps. It is a SvelteKit server that talks to
[femme](https://github.com/fmtracker/femme), the API. The browser never sees the femme token and
never calls femme.

## Running it

You need Nix with devenv and a femme on `http://127.0.0.1:5882`.

```sh
devenv shell
bun install
bun run seed   # three listeners for a local femme: ada, grace and private pia, password fmtracker-dev
devenv up      # http://localhost:5173
```

For the sign-in pages and for sending your own address through, the local femme needs, in its
`devenv.local.nix`:

```nix
{ env.FEMME_WEB_URL = "http://localhost:5173"; env.FEMME_TRUST_PROXY = "1"; env.FEMME_ANON_RATE = "0"; }
```

## Variables

| Variable          | Meaning                                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| `FEMME_API_URL`   | Where this server reaches femme, without a trailing slash                          |
| `PUBLIC_API_URL`  | Where players reach femme; shown on the site                                       |
| `ORIGIN`          | The site's own address, for the built server                                       |
| `ADDRESS_HEADER`  | Header with the visitor's address behind a proxy; the image sets `x-forwarded-for` |
| `BODY_SIZE_LIMIT` | Largest request; the image sets `33M` for imports                                  |

For profiles in a font of Google Fonts the server fetches it from `fonts.google.com`, `fonts.googleapis.com` and
`fonts.gstatic.com`. Browsers get it from this server, so Google does not see them.

## Checks

| Command         | What it does                                                          |
| --------------- | --------------------------------------------------------------------- |
| `bun run check` | Format, lint and types                                                |
| `bun run test`  | Unit tests                                                            |
| `bun run build` | The server in `build/`                                                |
| `bun run e2e`   | Browser tests against the local femme, which must run with its worker |

femme allows five registrations an hour from one address. The browser tests send a random address
for each, which femme reads with `FEMME_TRUST_PROXY=1`.

The test of connections plays Spotify itself, on port 5997. It is skipped unless femme and its worker have
`FEMME_CONNECTIONS_KEY` set to 64 hex digits, `FEMME_SPOTIFY_AUTH_URL` and `FEMME_SPOTIFY_API_URL` to `http://127.0.0.1:5997`, and `FEMME_WEB_URL` to `http://localhost:4173`.

The tests of the admin pages, of reset links and of closed sign-ups are skipped unless `E2E_ADMIN` names the only admin of the local femme, with the
password `fmtracker-dev`. `femme admin ada` makes one of the seeded listeners an owner.
