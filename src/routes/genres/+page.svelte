<script lang="ts">
  import Tags from "@tabler/icons-svelte-runes/icons/tags";
  import Title from "#lib/components/Title.svelte";
  import World from "@tabler/icons-svelte-runes/icons/world";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import GenreBubbles from "#lib/components/GenreBubbles.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import Pager from "#lib/components/Pager.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import WorldMap from "#lib/components/WorldMap.svelte";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  // Someone who has played nothing yet has only the list to look at.
  const yours = $derived(data.hasNoPlays ? null : (data.yours?.value ?? null));
  const failed = $derived(data.yours?.error ?? null);
</script>

{#snippet directory()}
  <form role="search" class="flex max-w-md gap-2">
    <input
      class="input"
      type="search"
      name="q"
      value={data.q}
      placeholder="Find a genre"
      aria-label="Find a genre"
    />
    <Button type="submit">Search</Button>
  </form>
  {#if data.genres.length === 0}
    <Empty>{data.q ? `No genre holds "${data.q}".` : "No genres yet."}</Empty>
  {:else}
    <ul class="flex flex-wrap gap-2">
      {#each data.genres as genre (genre.id)}
        <li><a class="chip" href="/genres/{genre.id}">{genre.name}</a></li>
      {/each}
    </ul>
  {/if}
  <Pager current={data.page} more={data.genres.length === 200} />
{/snippet}

<Head title="Genres" description="Every genre {data.site.name} knows, with its top artists." />

<div class="sections">
  <div class="flex flex-col gap-5">
    <h1>{yours ? "Your genres" : "Genres"}</h1>
    {#if failed}
      <Notice tone="error">Your own genres could not be loaded. {failed}</Notice>
    {/if}
    {#if yours}
      <PeriodPicker current={data.period} />
      {#if yours.genres.length > 0}
        <GenreBubbles genres={yours.genres} />
      {:else}
        <Empty>
          No plays with a known genre here.
          {#if data.period !== "all"}<a class="link" href="?period=all">See all time</a>{/if}
        </Empty>
      {/if}
    {:else}
      {@render directory()}
    {/if}
  </div>

  {#if yours}
    {#if yours.countries.length > 0}
      <section class="flex flex-col gap-3">
        <Title icon={World}>Where your music comes from</Title>
        <div class="card grid gap-8 lg:grid-cols-[1fr_18rem]">
          <WorldMap countries={yours.countries} />
          <RankList items={ranked("countries", yours.countries.slice(0, 10))} />
        </div>
      </section>
    {/if}
    <section class="flex flex-col gap-5">
      <Title icon={Tags}>All genres</Title>
      {@render directory()}
    </section>
  {/if}
</div>
