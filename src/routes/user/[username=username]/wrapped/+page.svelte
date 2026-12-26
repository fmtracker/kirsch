<script lang="ts">
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import { spanKey, spanName } from "#lib/wrapped.ts";

  let { data, params } = $props();

  const base = $derived(`/user/${params.username}/wrapped`);
</script>

<Head
  title="{params.username}'s Wrapped"
  description="{params.username}'s listening, year by year"
/>

{#if data.years.length === 0}
  <Empty>No plays yet, so there is nothing to wrap.</Empty>
{:else}
  <div class="sections">
    {#each data.years as { year, months } (year.year)}
      <section class="flex flex-col gap-4">
        <a
          class="card flex items-end justify-between gap-4 bg-linear-to-br! from-slate to-obsidian hover:shadow-raised"
          href="{base}/{spanKey(year)}"
        >
          <span class="text-head font-light text-white">{spanName(year)}</span>
          <span class="text-accent">Play Wrapped</span>
        </a>
        <ul class="flex flex-wrap gap-2">
          {#each months as month (month.month)}
            <li><a class="chip" href="{base}/{spanKey(month)}">{spanName(month)}</a></li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
{/if}
