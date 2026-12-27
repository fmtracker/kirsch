<script lang="ts">
  /** `mirror` has the bars grow both ways out of the middle. */
  let { mirror = false }: { mirror?: boolean } = $props();

  // The page cannot hear the music, so the bars only look alive: each has its own height and pace.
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

<div class={["visualizer", { mirror }]} aria-hidden="true">
  {#each bars as { peak, seconds, start }, i (i)}
    <span
      style:--peak={peak}
      style:animation-duration="{seconds}s"
      style:animation-delay="{start}s"
    ></span>
  {/each}
</div>
