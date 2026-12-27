<script lang="ts">
  import { untrack } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { count } from "#lib/format.ts";

  type Props = {
    value: number;
    /** Text that follows the number belongs in here, or it stands still while the number rises. */
    format?: (value: number) => string;
  };
  /** Its digits rise one after the other when it scrolls into view, and again for a new number. */
  let { value, format = count }: Props = $props();

  let phase = $state<"waiting" | "rising" | "still">("waiting");
  let seen = $state(false);
  /** Starts the digits over, also in the middle of the last run. */
  let run = $state(0);
  let last: number | null = null;

  // A digit is a step of its own, and what stands between two of them is one too.
  const parts = $derived(format(value).match(/\p{Nd}|\P{Nd}+/gu) ?? []);

  function whenSeen(node: Element) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      seen = true;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }

  $effect(() => {
    if (!seen || value === last) return;
    last = value;
    untrack(() => {
      run += 1;
      phase = prefersReducedMotion.current ? "still" : "rising";
    });
  });
</script>

<!-- The real number is always there, for screen readers and to keep the width. -->
<span class="relative inline-block whitespace-nowrap" {@attach whenSeen}>
  <span class={phase === "waiting" ? "count-waiting" : phase === "rising" ? "opacity-0" : ""}>
    {format(value)}
  </span>{#if phase === "rising"}
    {#key run}
      <span class="absolute inset-x-0 top-0" aria-hidden="true">
        {#each parts as part, index (index)}
          <span
            class="count-step"
            style:--step={index}
            style:--blur={run > 1 ? "6px" : null}
            onanimationend={index === parts.length - 1 ? () => (phase = "still") : undefined}
          >
            {part}
          </span>
        {/each}
      </span>
    {/key}
  {/if}
</span>
