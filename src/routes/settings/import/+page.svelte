<script lang="ts">
  import Apple from "phosphor-svelte/lib/AppleLogoIcon";
  import Lastfm from "phosphor-svelte/lib/LastfmLogoIcon";
  import { enhance } from "$app/forms";
  import { invalidate, refreshAll } from "$app/navigation";
  import { PUBLIC_API_URL } from "$app/env/public";
  import Button from "#lib/components/Button.svelte";
  import Confirm from "#lib/components/Confirm.svelte";
  import Copy from "#lib/components/Copy.svelte";
  import Head from "#lib/components/Head.svelte";
  import ListenBrainz from "#lib/components/ListenBrainzIcon.svelte";
  import type { Icon } from "#lib/icon.ts";
  import { serviceOf } from "#lib/services.ts";
  import { toast } from "#lib/toast.ts";
  import { count, date, plural } from "#lib/format.ts";

  let { data, form } = $props();

  const spotify = serviceOf("spotify");
  const limit = 32 * 1024 * 1024;
  const running = $derived(data.imports.some((entry) => entry.finished_at === null));

  let progress = $state<number | null>(null);
  let large = $state(false);
  let over = $state(false);
  let confirm = $state<Confirm>();

  // The worker does the import; the list is asked again until it is done.
  $effect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      if (!document.hidden) void invalidate("app:imports");
    }, 3000);
    return () => {
      clearInterval(timer);
      // The last plays have arrived, so the notice about having none may be old.
      void invalidate("app:plays");
    };
  });

  /** `fetch` cannot report how far an upload is. */
  function upload(file: File) {
    large = file.size > limit;
    if (large) {
      toast(`${file.name} is larger than 32 MB. Split it and send the pieces.`, "error");
      return;
    }
    progress = 0;
    const request = new XMLHttpRequest();
    request.open("POST", "/api/imports");
    request.setRequestHeader("content-type", "application/octet-stream");
    request.upload.onprogress = (event) =>
      (progress = Math.round((event.loaded / file.size) * 100));
    request.onloadend = async () => {
      progress = null;
      if (request.status === 202) {
        toast(`${file.name} is uploaded. The import runs now.`);
        await invalidate("app:imports");
        return;
      }
      try {
        toast((JSON.parse(request.responseText) as { message: string }).message, "error");
      } catch {
        toast("The upload did not finish", "error");
      }
    };
    request.send(file);
  }

  function choose(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    if (file) upload(file);
    event.currentTarget.value = "";
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    over = false;
    const file = event.dataTransfer?.files[0];
    if (file && progress === null) upload(file);
  }

  async function undo() {
    const response = await fetch("/api/scrobbles?source=import", { method: "DELETE" }).catch(
      () => null,
    );
    const answer: { deleted?: number; message?: string } | null = await response
      ?.json()
      .catch(() => null);
    if (!response?.ok) throw new Error(answer?.message ?? "Could not reach the site");
    toast(`${plural(answer?.deleted ?? 0, "play")} removed`);
    await refreshAll();
  }
</script>

<Head title="Import and export" description="Bring your listening history, or take it with you." />

{#snippet brand(Mark: Icon, name: string, color?: string)}
  <dt class="flex items-center gap-2 font-medium text-white">
    <Mark size={18} weight="fill" {color} class="shrink-0" aria-hidden="true" />{name}
  </dt>
{/snippet}

<h1>Import and export</h1>

<section class="card flex flex-col gap-4">
  <h2>Coming from Last.fm? Use ezcrobbler</h2>
  <p class="text-small text-cloud">
    <a class="link" href="https://github.com/fmtracker/ezcrobbler" rel="noreferrer">ezcrobbler</a>
    is our importer for the terminal. It brings your Last.fm history straight here, and continues
    where it stopped if interrupted.
  </p>
  <div class="flex flex-col gap-1">
    <h3 class="text-small font-medium">Run it with Nix</h3>
    <Copy
      value="nix run github:fmtracker/ezcrobbler -- --url {PUBLIC_API_URL}"
      label="the Nix command"
    />
  </div>
  <div class="flex flex-col gap-1">
    <h3 class="text-small font-medium">Or install it with Go, then run it</h3>
    <Copy value="go install github.com/fmtracker/ezcrobbler@latest" label="the install command" />
    <Copy value="ezcrobbler --url {PUBLIC_API_URL}" label="the run command" />
  </div>
  <p class="text-small text-cloud">
    It asks for a
    <a class="link" href="https://www.last.fm/api/account/create" rel="noreferrer">
      Last.fm API key
    </a>
    and your username there. Your Last.fm recent listening must not be hidden while it runs. To sign
    in here, use your password or a token from <a class="link" href="/settings/players">Players</a>.
  </p>
</section>

<section class="card flex flex-col gap-4">
  <h2>Import a file</h2>
  {#if data.site.features.imports}
    <label
      class={[
        "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center has-focus-visible:outline-2 has-focus-visible:outline-accent",
        over ? "border-accent bg-graphite" : "border-steel bg-carbon",
      ]}
      ondragover={(event) => {
        event.preventDefault();
        over = true;
      }}
      ondragleave={() => (over = false)}
      ondrop={drop}
    >
      <span class="font-medium text-white">Drop a file here or choose one</span>
      <span class="text-small text-smoke">
        At most 32 MB and 500,000 entries. Sending a file again adds nothing.
      </span>
      <input
        type="file"
        class="sr-only"
        accept=".json,.jsonl,.csv"
        onchange={choose}
        disabled={progress !== null}
      />
    </label>
    {#if progress !== null}
      <label class="flex items-center gap-3 text-small text-silver">
        Uploading
        <progress class="flex-1" max="100" value={progress}></progress>
        <span class="tabular-nums">{progress}%</span>
      </label>
    {/if}
    {#if large}
      <p class="text-small text-cloud">
        A file with one object or row per line can be split like this:
      </p>
      <code class="rounded-lg bg-carbon px-3 py-2 font-mono text-small">
        split -C 30M history.jsonl part-
      </code>
    {/if}

    <dl class="grid gap-3 text-small md:grid-cols-2">
      <div>
        {@render brand(Lastfm, "Last.fm")}
        <dd>
          Without ezcrobbler, or for loved tracks, use an export tool such as
          <a class="link" href="https://lastfm.ghan.nl/export/" rel="noreferrer">lastfm.ghan.nl</a>
          (Scrobbles, CSV; loved tracks as JSON) or
          <a class="link" href="https://benjaminbenben.com/lastfm-to-csv/" rel="noreferrer">
            lastfm-to-csv
          </a>. Use one tool's file, not both.
        </dd>
      </div>
      <div>
        {@render brand(ListenBrainz, "ListenBrainz")}
        <dd>
          The files in <code class="font-mono">listens/</code> of the ZIP, joined:
          <code class="font-mono">cat listens/*/*.jsonl &gt; history.jsonl</code>
        </dd>
      </div>
      <div>
        {@render brand(spotify.icon, spotify.name, spotify.color)}
        <dd>
          Each <code class="font-mono">Streaming_History_Audio_*.json</code> of the extended
          streaming history.
        </dd>
      </div>
      <div>
        {@render brand(Apple, "Apple Music")}
        <dd>
          <code class="font-mono">Apple Music - Play History Daily Tracks.csv</code>, from the copy
          of your data you can request at
          <a class="link" href="https://privacy.apple.com/" rel="noreferrer">privacy.apple.com</a>.
          It has no albums and only the hour of a play, so the minutes are made up. Do not import
          months that are already here from another service, or they count twice.
        </dd>
      </div>
      <div>
        <dt class="font-medium text-white">{data.site.name} or anything else</dt>
        <dd>
          Your export, or one JSON object per line with <code class="font-mono">artist</code>,
          <code class="font-mono">title</code> and <code class="font-mono">listened_at</code> in
          Unix seconds.
        </dd>
      </div>
    </dl>
  {:else}
    <p class="text-cloud">Imports are turned off for now.</p>
  {/if}
</section>

<section class="card flex flex-col gap-3">
  <h2>Imports</h2>
  {#if data.imports.length === 0}
    <p class="text-cloud">Nothing imported yet.</p>
  {:else}
    <ul aria-live="polite">
      {#each data.imports as entry (entry.id)}
        <li class="flex flex-wrap items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
          <span class="min-w-0 flex-1">
            <span class="block text-white">
              {entry.finished_at === null ? "Running" : "Finished"},
              {date(entry.created_at, data.timeZone)}
            </span>
            <span class="text-small text-cloud tabular-nums">
              {count(entry.total)} entries: {count(entry.accepted)} added,
              {count(entry.duplicates)} duplicates, {count(entry.ignored)} left out
            </span>
          </span>
          {#if entry.finished_at === null}
            <form method="POST" action="?/stop" {@attach enhance()}>
              <input type="hidden" name="id" value={entry.id} />
              <Button type="submit" variant="danger" small>Stop</Button>
            </form>
          {/if}
        </li>
      {/each}
    </ul>
    <div class="flex flex-wrap items-center gap-3">
      <Button variant="danger" onclick={() => confirm?.open()}>Undo all imports</Button>
    </div>
    <Confirm
      bind:this={confirm}
      title="Undo all imports?"
      confirm="Delete"
      word="delete"
      onconfirm={undo}
    >
      Every play that came from an import is deleted for good. Plays from your players stay.
    </Confirm>
  {/if}
</section>

<section class="card flex flex-col items-start gap-3">
  <h2>Export</h2>
  <p>
    Your profile, plays, loves, corrections, covers, shouts, follows and playlists in one file, one
    JSON object per line.
  </p>
  <Button href="/api/export" download data-sveltekit-reload>Download export</Button>
</section>
