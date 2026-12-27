<script lang="ts">
  import { untrack } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion, Tween } from "svelte/motion";
  import { count } from "#lib/format.ts";

  type Props = {
    value: number;
    duration?: number;
    /** Text that follows the number belongs in here, or it stands apart while the number grows. */
    format?: (value: number) => string;
  };
  /** Counts up from 0 when it scrolls into view, and later from the old number to a new one. */
  let { value, duration = 900, format = count }: Props = $props();

  const shown = new Tween(0, { easing: cubicOut });
  let phase = $state<"waiting" | "counting" | "still">("waiting");
  let blurred = $state(false);
  /** Tells a run from the one it interrupts, and restarts the blur. */
  let run = $state(0);
  let seen = $state(false);
  let target: number | null = null;

  function whenSeen(node: Element) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      seen = true;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }

  async function go(to: number) {
    blurred = target !== null;
    target = to;
    const mine = ++run;
    phase = "counting";
    await shown.set(to, { duration: prefersReducedMotion.current ? 0 : duration });
    if (mine === run) phase = "still";
  }

  $effect(() => {
    const to = value;
    if (seen && to !== target) untrack(() => void go(to));
  });
</script>

<!-- The real number is always there, for screen readers and to keep the width. -->
<span class="relative inline-block whitespace-nowrap" {@attach whenSeen}>
  <span class={phase === "waiting" ? "count-waiting" : phase === "counting" ? "opacity-0" : ""}>
    {format(value)}
  </span>{#if phase === "counting"}
    {#key run}
      <span
        class={["absolute inset-x-0 top-0", blurred ? "count-changing" : "fade-up"]}
        style:--count-duration="{duration}ms"
        aria-hidden="true"
      >
        {format(Math.round(shown.current))}
      </span>
    {/key}
  {/if}
</span>
