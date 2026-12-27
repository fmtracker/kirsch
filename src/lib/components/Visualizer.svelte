<script lang="ts">
  import type { Widget } from "#lib/server/femme/schemas.ts";

  let { kind }: { kind: Exclude<Widget["visualizer"], "none"> } = $props();

  // The page cannot hear the music, so it only looks alive: each bar has its own height and pace.
  // Fixed ones, so that the server and the browser draw the same.
  const bars = Array.from({ length: 32 }, (_, i) => {
    const random = (seed: number) => Math.abs(Math.sin((i + 1) * seed)) % 1;
    return {
      peak: 0.55 + 0.45 * random(12.99),
      seconds: 1.1 + 1.3 * random(78.23),
      start: -3 * random(37.72),
    };
  });
</script>

<div class={["visualizer", kind]} aria-hidden="true">
  {#if kind === "wave"}
    {#each [0, 1] as i (i)}
      <!-- Twice as wide as its place, so that it can move by half and begin again unseen. -->
      <svg viewBox="0 0 200 40" preserveAspectRatio="none">
        <path d="M0 20Q12.5 0 25 20T50 20 75 20 100 20 125 20 150 20 175 20 200 20V40H0Z" />
      </svg>
    {/each}
  {:else if kind === "rings"}
    {#each [0, 1, 2, 3] as i (i)}<span style:--i={i}></span>{/each}
  {:else}
    {#each bars as { peak, seconds, start }, i (i)}
      <span
        style:--i={i}
        style:--peak={peak}
        style:--seconds="{seconds}s"
        style:--start="{start}s"
      ></span>
    {/each}
  {/if}
</div>
