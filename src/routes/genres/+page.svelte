<script lang="ts">
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Pager from "#lib/components/Pager.svelte";

  let { data } = $props();
</script>

<Head title="Genres" description="Every genre fmtracker knows, with its top artists." />

<div class="flex flex-col gap-5">
  <h1>Genres</h1>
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
</div>
