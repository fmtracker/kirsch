<script lang="ts">
  import { enhance } from "$app/forms";
  import Art from "#lib/components/Art.svelte";
  import Button from "#lib/components/Button.svelte";
  import Head from "#lib/components/Head.svelte";
  import { plural } from "#lib/format.ts";
  import Ask from "../../../Ask.svelte";
  import Result from "../../../Result.svelte";
  import ItemForm from "./ItemForm.svelte";

  let { data } = $props();

  const words = { artists: "artist", albums: "album", tracks: "track" };
  const word = $derived(words[data.kind]);
  const sources: Record<string, string> = {
    spotify: "Spotify",
    deezer: "Deezer",
    tidal: "Tidal",
    itunes: "iTunes",
    coverartarchive: "Cover Art Archive",
  };
  const nameOf = (source: string) => sources[source] ?? source;
  const item = $derived(data.item);
</script>

<Head title="{data.name}: admin" description="Correct this {word} for everyone." />

<div>
  <h1>{data.name}</h1>
  <p class="text-small text-smoke">
    <a class="quiet-link" href="/{word}/{data.id}">See the {word}</a>{#if data.artist}
      , by
      <a class="quiet-link text-silver" href="/admin/music/artists/{data.artist.id}">
        {data.artist.name}
      </a>
    {/if}, id {data.id}, {plural(item.plays, "play")}
  </p>
</div>

{#key `${data.kind}/${data.id}`}
  <ItemForm values={data.values} />
{/key}

{#if "state" in item && data.kind !== "albums"}
  <section class="card flex flex-col items-start gap-3" aria-labelledby="lookup-title">
    <h2 id="lookup-title">MusicBrainz</h2>
    <p class="text-small text-cloud">
      {item.fixed
        ? "The details were set by an admin, so lookups leave them alone."
        : `State of the lookup: ${item.state}.`}
    </p>
    <Ask
      action="lookup"
      button="Look up again"
      title="Look up {data.name} again?"
      confirm="Look up"
      danger={false}
    >
      What MusicBrainz knows replaces the details, also those an admin set.
    </Ask>
    <Result of="lookup" />
  </section>
{/if}

{#if "albums" in item}
  <section class="card flex flex-col gap-3" aria-labelledby="covers-title">
    <div>
      <h2 id="covers-title">Cover</h2>
      <p class="text-small text-cloud">
        A track shows the cover of the album it was played from, or else its artist.
      </p>
    </div>
    <ul class="flex flex-col gap-2" aria-label="Covers">
      {#each item.albums as album (album.id)}
        <li class="flex items-center gap-3">
          <Art kind="albums" id={album.id} size={40} />
          <a class="quiet-link min-w-0 flex-1 text-white" href="/admin/music/albums/{album.id}">
            {album.title}
          </a>
          <Button
            href="/admin/music/albums/{album.id}?refetch#picture-title"
            small
            variant="secondary"
            aria-label="Re-fetch the cover of {album.title}"
            data-sveltekit-preload-data="off"
          >
            Re-fetch cover
          </Button>
        </li>
      {:else}
        <li class="flex items-center gap-3">
          <Art kind="artists" id={item.artist.id} size={40} />
          <span class="min-w-0 flex-1 text-white">{item.artist.name}</span>
          <Button
            href="/admin/music/artists/{item.artist.id}?refetch#picture-title"
            small
            variant="secondary"
            aria-label="Re-fetch the picture of {item.artist.name}"
            data-sveltekit-preload-data="off"
          >
            Re-fetch picture
          </Button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if data.kind !== "tracks" && "has_picture" in item}
  <section class="card flex flex-col items-start gap-4" aria-labelledby="picture-title">
    <h2 id="picture-title">Picture</h2>
    <!-- The time makes the browser ask again, as it keeps pictures for an hour. -->
    <img
      src="/art/{data.kind}/{data.id}?size=medium&at={data.now}"
      alt="Now shown for {data.name}"
      width="160"
      height="160"
      class={["size-40 object-cover", data.kind === "artists" ? "rounded-full" : "rounded-xl"]}
    />
    <!-- Not on hover: each time asks all sources, and Spotify allows few searches a day. -->
    {#if !data.found}
      <Button
        href="?refetch"
        small
        variant="secondary"
        data-sveltekit-noscroll
        data-sveltekit-preload-data="off"
      >
        Re-fetch {data.kind === "albums" ? "cover" : "picture"}
      </Button>
    {:else}
      <ul class="flex flex-wrap gap-4" aria-label="Found pictures">
        {#each data.found as found (found.source)}
          <li>
            <form
              method="POST"
              action="?/takePicture"
              class="flex flex-col items-start gap-2"
              {@attach enhance()}
            >
              <input type="hidden" name="source" value={found.source} />
              <img
                src="data:{found.type};base64,{found.image}"
                alt="{data.name} at {nameOf(found.source)}"
                width="160"
                height="160"
                class={[
                  "size-40 object-cover",
                  data.kind === "artists" ? "rounded-full" : "rounded-xl",
                ]}
              />
              <span class="text-caption text-smoke">{nameOf(found.source)}</span>
              <Button type="submit" small aria-label="Use the one of {nameOf(found.source)}">
                Use this
              </Button>
            </form>
          </li>
        {:else}
          <li class="text-small text-cloud">No source has one right now.</li>
        {/each}
      </ul>
    {/if}
    <form
      method="POST"
      action="?/picture"
      enctype="multipart/form-data"
      class="flex w-full flex-col items-start gap-3"
      {@attach enhance()}
    >
      <label class="flex w-full max-w-md flex-col gap-1 text-small font-medium text-white">
        New picture
        <input
          type="file"
          name="picture"
          accept="image/jpeg,image/png,image/webp"
          class="input font-normal"
          required
        />
        <span class="text-caption font-normal text-smoke">
          A JPEG, PNG or WebP image of at most 1 MB. Browsers may show the old one for an hour.
        </span>
      </label>
      <Button type="submit" small>Set picture</Button>
    </form>
    {#if item.has_picture}
      <Ask
        action="removePicture"
        button="Remove picture"
        title="Remove the picture?"
        confirm="Remove"
      >
        The one that is found automatically shows again.
      </Ask>
    {/if}
    <Result of="picture" />
  </section>
{/if}

<section class="card flex flex-col gap-3" aria-labelledby="names-title">
  <div>
    <h2 id="names-title">Other names</h2>
    <p class="text-small text-cloud">Plays with these names count for this {word}.</p>
  </div>
  <Result of="names" />
  {#if item.other_names.length === 0}
    <p class="text-small text-smoke">None.</p>
  {:else}
    <ul class="flex flex-col gap-2" aria-label="Other names">
      {#each item.other_names as other, index (index)}
        <li class="flex items-center justify-between gap-3">
          <span class="min-w-0 text-white">{other.name}</span>
          {#if other.id !== null}
            <Ask
              action="split"
              fields={{ id: other.id }}
              button="Split off"
              label="Split off {other.name}"
              title="Split off {other.name}?"
              confirm="Split off"
              danger={false}
            >
              {other.name} becomes an artist of its own again.
            </Ask>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="card flex flex-col gap-4" aria-labelledby="merge-title">
  <div>
    <h2 id="merge-title">Merge</h2>
    <p class="text-small text-cloud">
      For one {word} that is here twice. {data.name} goes into the other one, with all its plays.
      {#if data.artist}Only another {word} of {data.artist.name} works.{/if}
    </p>
  </div>
  <form class="flex max-w-xl gap-2" role="search" data-sveltekit-noscroll data-sveltekit-keepfocus>
    <input
      class="input"
      type="search"
      name="into"
      value={data.into}
      aria-label="Find the other {word} by name or id"
      placeholder="Name or id"
      autocomplete="off"
      spellcheck="false"
    />
    <Button type="submit">Find</Button>
  </form>
  <Result of="merge" />
  {#if data.targets}
    <ul class="flex flex-col gap-2" aria-label="Found {data.kind}">
      {#each data.targets as target (target.id)}
        <li class="flex items-center gap-3">
          {#if data.kind !== "tracks"}<Art kind={data.kind} id={target.id} size={40} />{/if}
          <span class="min-w-0 flex-1">
            <a class="quiet-link text-white" href="/{word}/{target.id}">{target.name}</a>
            <span class="block text-caption text-smoke">Id {target.id}</span>
          </span>
          <Ask
            action="merge"
            fields={{ into: target.id }}
            button="Merge"
            label="Merge into {target.name}, id {target.id}"
            title="Merge into {target.name}?"
            confirm="Merge"
          >
            {data.name} and its plays go into {target.name}, for everyone.
            {data.kind === "artists"
              ? "You can split the name off again."
              : "There is no way back."}
          </Ask>
        </li>
      {:else}
        <li class="text-small text-cloud">No other {word} found for "{data.into}".</li>
      {/each}
    </ul>
  {/if}
</section>
