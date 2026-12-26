<script lang="ts">
  import Backdrop from "#lib/components/Backdrop.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Genres from "#lib/components/Genres.svelte";
  import Head from "#lib/components/Head.svelte";
  import RankList from "#lib/components/RankList.svelte";

  let { data } = $props();
</script>

<Head title={data.genre.name} description="The top {data.genre.name} artists on fmtracker." />

<div class="sections">
  <header class="relative">
    {#if data.genre.top_artists[0]}
      <Backdrop kind="artists" id={data.genre.top_artists[0].id} />
    {/if}
    <h1>{data.genre.name}</h1>
  </header>
  <section class="flex flex-col gap-3">
    <h2>Top artists</h2>
    {#if data.genre.top_artists.length === 0}
      <Empty>No artists in this genre yet.</Empty>
    {:else}
      <div class="card">
        <RankList
          items={data.genre.top_artists.map((artist) => ({
            key: artist.id,
            name: artist.name,
            href: `/artist/${artist.id}`,
            count: artist.plays,
            art: { kind: "artists", id: artist.id },
          }))}
        />
      </div>
    {/if}
  </section>
  {#if data.genre.related.length > 0}
    <section class="flex flex-col gap-3">
      <h2>Related genres</h2>
      <Genres genres={data.genre.related} />
    </section>
  {/if}
</div>
