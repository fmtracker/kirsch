<script lang="ts">
  import { page } from "$app/state";
  import Art from "#lib/components/Art.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Head from "#lib/components/Head.svelte";
  import { withQuery } from "#lib/page.ts";
  import Ask from "../Ask.svelte";
  import Result from "../Result.svelte";
  import SearchBox from "../SearchBox.svelte";

  let { data } = $props();

  const kinds = [
    { kind: "artists", name: "Artists" },
    { kind: "albums", name: "Albums" },
    { kind: "tracks", name: "Tracks" },
  ] as const;
</script>

<Head title="Music" description="Correct artists, albums and tracks for everyone." />

<h1>Music</h1>
<p>What you change here changes for everyone.</p>

<SearchBox label="Search {data.kind}" q={data.q} keep={{ kind: data.kind }} />
<Filter
  label="Kind"
  options={kinds.map(({ kind, name }) => ({
    href: withQuery(page.url, { kind }),
    name,
    current: kind === data.kind,
  }))}
/>

{#if !data.items}
  <section class="card flex flex-col items-start gap-3" aria-labelledby="refetch-title">
    <h2 id="refetch-title">Covers</h2>
    <p class="text-small text-cloud">
      For one wrong cover, search for it and re-fetch or replace it there.
    </p>
    <Ask
      action="refetch"
      button="Re-fetch all covers"
      title="Re-fetch all covers?"
      confirm="Re-fetch"
      danger={false}
    >
      Each cover and artist picture is asked for again when it is next shown. Those that an admin
      set stay.
    </Ask>
    <Result of="refetch" />
  </section>
{/if}

{#if data.items?.length === 0}
  <Empty>Nothing found for "{data.q}".</Empty>
{:else if data.items}
  <ul class="card grid gap-x-5 lg:grid-cols-2" aria-label="Found {data.kind}">
    {#each data.items as item (item.id)}
      <li class="min-w-0">
        <a
          href="/admin/music/{data.kind}/{item.id}"
          class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite"
        >
          {#if data.kind === "tracks"}
            <Art kind="artists" id={item.artist?.id} size={44} />
          {:else}
            <Art kind={data.kind} id={item.id} size={44} />
          {/if}
          <span class="min-w-0">
            <span class="block truncate text-white">{item.name}</span>
            {#if item.artist}
              <span class="block truncate text-small text-cloud">{item.artist.name}</span>
            {/if}
          </span>
        </a>
      </li>
    {/each}
  </ul>
{/if}
