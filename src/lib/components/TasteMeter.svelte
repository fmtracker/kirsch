<script lang="ts">
  /** How much of someone's taste the visitor shares, which leads to what they have in common. */
  let { percent, href }: { percent: number; href: string } = $props();

  const shown = $derived(Math.round(percent));
</script>

<a {href} class="group flex items-center gap-3">
  <span class="relative grid size-14 place-items-center">
    <svg viewBox="0 0 56 56" class="absolute inset-0 -rotate-90" fill="none" aria-hidden="true">
      <circle cx="28" cy="28" r="25" stroke-width="4" class="stroke-ash" />
      <!-- At nothing, a round end would still be a dot. -->
      {#if shown > 0}
        <circle
          cx="28"
          cy="28"
          r="25"
          stroke-width="4"
          stroke-linecap="round"
          pathLength="100"
          stroke-dasharray="{shown} 100"
          class="stroke-accent"
        />
      {/if}
    </svg>
    <span class="font-medium text-white tabular-nums">{shown}%</span>
  </span>
  <span class="text-accent group-hover:underline">taste match with you</span>
</a>
