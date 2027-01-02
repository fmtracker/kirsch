<script lang="ts">
  import ChartLine from "phosphor-svelte/lib/ChartLineIcon";
  import { bucketLabel, plural } from "#lib/format.ts";
  import type { Settled } from "#lib/server/settled.ts";
  import Block from "./Block.svelte";
  import Sparkline from "./Sparkline.svelte";
  import Title from "./Title.svelte";

  type Month = { bucket: string; plays: number };

  /** What everyone played of an artist, album or track. */
  let { of }: { of: Promise<Settled<Month[]>> } = $props();

  const nameOf = (month: Month | undefined) => month && bucketLabel(month.bucket, "month");
</script>

<section class="flex min-w-0 flex-col gap-3">
  <Title icon={ChartLine}>Plays in the last 12 months</Title>
  <Block {of} height="h-[199px]">
    {#snippet children(months)}
      {const peak = $derived(months.reduce((a, b) => (b.plays > a.plays ? b : a)))}
      <div class="card">
        {#if peak.plays > 0}
          <p class="text-small text-cloud tabular-nums">
            Most in <span class="font-medium text-white">{nameOf(peak)}</span>,
            {plural(peak.plays, "play")}
          </p>
          <Sparkline plays={months.map((month) => month.plays)} bucket="month" wide />
          <p class="mt-1 flex justify-between text-caption text-smoke" aria-hidden="true">
            <span>{nameOf(months[0])}</span>
            <span>{nameOf(months.at(-1))}</span>
          </p>
        {:else}
          <p class="text-small text-cloud">Nobody played this in the last 12 months.</p>
        {/if}
      </div>
    {/snippet}
  </Block>
</section>
