<script lang="ts">
  import Lastfm from "phosphor-svelte/lib/LastfmLogoIcon";
  import { enhance } from "$app/forms";
  import { PUBLIC_API_URL } from "$app/env/public";
  import Button from "#lib/components/Button.svelte";
  import Copy from "#lib/components/Copy.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import ListenBrainz from "#lib/components/ListenBrainzIcon.svelte";
  import Toast from "#lib/components/Toast.svelte";
  import { date } from "#lib/format.ts";

  let { data, form } = $props();
</script>

<Head title="Players" description="Connect a music player to {data.site.name}." />

<h1>Players</h1>
{#if data.welcome}
  <Toast tone="info" text="Your account is ready. Connect a player to start counting." />
{/if}

{#if data.site.features.connections}
  <p>
    Some services need no player:
    <a class="link" href="/settings/connections">connect an account</a>.
  </p>
{/if}

<section class="card flex flex-col gap-4">
  <h2>Create a token</h2>
  <form
    method="POST"
    action="?/create"
    class="flex max-w-xl flex-wrap items-end gap-3"
    {@attach enhance()}
  >
    <Field label="Player name" name="name" placeholder="Phone" maxlength={100} required />
    <Button type="submit" variant="primary">Create token</Button>
  </form>
  {#if form && "token" in form && form.token}
    <div class="flex flex-col gap-2" role="status">
      <p class="text-white">The token for {form.name}. Copy it now, it is not shown again.</p>
      <Copy value={form.token} label="the token" />
    </div>
  {/if}
</section>

<section class="card flex flex-col gap-4">
  <h2>Addresses</h2>
  <div class="flex flex-col gap-1">
    <h3 class="flex items-center gap-2 text-small font-medium">
      <ListenBrainz size={18} class="shrink-0" />
      ListenBrainz players: server address, with your token
    </h3>
    <Copy value={PUBLIC_API_URL} label="the ListenBrainz address" />
  </div>
  <div class="flex flex-col gap-1">
    <h3 class="text-small font-medium">Web Scrobbler: API URL, with your token</h3>
    <Copy value="{PUBLIC_API_URL}/webscrobbler" label="the Web Scrobbler address" />
    <p class="text-small text-cloud">
      In the extension's options, open Accounts, then the properties of ListenBrainz.
    </p>
  </div>
  <div class="flex flex-col gap-1">
    <h3 class="flex items-center gap-2 text-small font-medium">
      <Lastfm size={18} weight="fill" class="shrink-0" aria-hidden="true" />
      Last.fm players, such as Pano Scrobbler and multi-scrobbler
    </h3>
    <Copy value="{PUBLIC_API_URL}/2.0/" label="the Last.fm address" />
    <p class="text-small text-cloud">
      These sign in with your username and password, or through this site.
    </p>
  </div>
</section>

<section class="card flex flex-col gap-3">
  <h2>Tokens</h2>
  {#if data.tokens.length === 0}
    <p class="text-cloud">No tokens yet.</p>
  {:else}
    <ul>
      {#each data.tokens as token (token.id)}
        <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
          <span class="min-w-0 flex-1">
            <span class="block truncate text-white">{token.name ?? "Unnamed"}</span>
            <span class="text-caption text-smoke">
              {token.kind === "lastfm" ? "Last.fm sign-in" : "Token"}, made
              {date(token.created_at, data.timeZone)}
            </span>
          </span>
          <form method="POST" action="?/revoke" {@attach enhance()}>
            <input type="hidden" name="id" value={token.id} />
            <Button
              type="submit"
              variant="danger"
              small
              aria-label="Revoke {token.name ?? 'Unnamed'}"
            >
              Revoke
            </Button>
          </form>
        </li>
      {/each}
    </ul>
  {/if}
</section>
