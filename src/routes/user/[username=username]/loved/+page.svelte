<script lang="ts">
  import { page } from "$app/state";
  import Art from "#lib/components/Art.svelte";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import LoveButton from "#lib/components/LoveButton.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Time from "#lib/components/Time.svelte";
  import { withQuery } from "#lib/page.ts";

  let { data } = $props();

  const kinds = [
    { kind: "tracks", name: "Tracks" },
    { kind: "albums", name: "Albums" },
    { kind: "artists", name: "Artists" },
  ];
  const one = $derived(data.kind.slice(0, -1));
</script>

<Head title="{data.profile.username}: loved" description="What {data.profile.username} loves." />

<div class="flex flex-col gap-5">
  <Filter
    label="Kind"
    options={kinds.map(({ kind, name }) => ({
      href: `?kind=${kind}`,
      name,
      current: kind === data.kind,
    }))}
  />
  {#if data.items.length === 0}
    <Empty>
      {data.own
        ? `You love no ${data.kind} yet. Use the heart on a play or a page.`
        : `No loved ${data.kind} yet.`}
    </Empty>
  {:else}
    <ul class="card">
      {#each data.items as item (item.id)}
        <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
          {#if data.kind !== "tracks"}
            <Art kind={data.kind} id={item.id} size={44} />
          {/if}
          <span class="min-w-0 flex-1">
            <a class="quiet-link block truncate text-white" href="/{one}/{item.id}">{item.name}</a>
            {#if item.artist}
              <span class="block truncate text-small text-cloud">{item.artist}</span>
            {/if}
          </span>
          {#if data.own}
            <LoveButton kind={data.kind} id={item.id} loved name={item.name} />
          {/if}
          <span class="w-24 shrink-0 text-right text-caption text-smoke">
            <Time at={item.loved_at} now={data.now} timeZone={data.timeZone} />
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  <div class="flex justify-center gap-3">
    {#if page.url.searchParams.has("before")}
      <Button href={withQuery(page.url, { before: null })} variant="ghost">Newest</Button>
    {/if}
    {#if data.next}
      <Button href={withQuery(page.url, { before: data.next })}>Older</Button>
    {/if}
  </div>
</div>
