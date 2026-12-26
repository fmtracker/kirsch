<script lang="ts">
  import { page } from "$app/state";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Pager from "#lib/components/Pager.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Tabs from "#lib/components/Tabs.svelte";
  import { plural } from "#lib/format.ts";
  import { withQuery } from "#lib/page.ts";

  let { data } = $props();

  const kinds = [
    { kind: "artists", name: "Artists" },
    { kind: "albums", name: "Albums" },
    { kind: "tracks", name: "Tracks" },
  ] as const;
  const one = $derived(data.kind.slice(0, -1) as "artist" | "album" | "track");
  const items = $derived(
    data.items.map((item) => ({
      key: item.id,
      name: item.name,
      href: `/${one}/${item.id}`,
      sub: [item.artist, plural(item.plays, "play")].filter(Boolean).join(" · "),
      count: item.listeners,
      art: data.kind === "tracks" ? undefined : { kind: data.kind, id: item.id },
    })),
  );
</script>

<Head title="Charts" description="What everyone on fmtracker played lately." />

<div class="flex flex-col gap-5">
  <h1>Charts</h1>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <Tabs
      label="Kind"
      tabs={kinds.map(({ kind, name }) => ({
        href: withQuery(page.url, { kind, page: null }),
        name,
        current: kind === data.kind,
      }))}
    />
    <Tabs
      label="Days"
      tabs={[7, 30].map((days) => ({
        href: withQuery(page.url, { days, page: null }),
        name: `${days} days`,
        current: days === data.days,
      }))}
    />
  </div>
  {#if items.length === 0}
    <Empty>Nothing was played in these {data.days} days.</Empty>
  {:else}
    <p class="text-small text-smoke">Ordered by listeners, then plays.</p>
    <div class="card">
      <RankList {items} unit="listener" start={(data.page - 1) * 50 + 1} />
    </div>
  {/if}
  <Pager current={data.page} more={data.items.length === 50} />
</div>
