<script lang="ts">
  import ChartBar from "phosphor-svelte/lib/ChartBarIcon";
  import { bucketLabel } from "#lib/format.ts";
  import type { Settled } from "#lib/server/settled.ts";
  import Bars from "./Bars.svelte";
  import Block from "./Block.svelte";
  import Title from "./Title.svelte";

  /** What everyone played of an artist, album or track. */
  let { of }: { of: Promise<Settled<{ bucket: string; plays: number }[]>> } = $props();
</script>

<section class="flex flex-col gap-3">
  <Title icon={ChartBar}>Plays in the last 12 months</Title>
  <Block {of} height="h-[270px]">
    {#snippet children(months)}
      <div class="card">
        <Bars
          name="Plays by month"
          points={months.map((month) => ({
            label: bucketLabel(month.bucket, "month"),
            value: month.plays,
          }))}
        />
      </div>
    {/snippet}
  </Block>
</section>
