<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { count } from "#lib/format.ts";
  import { blur, cellsOf, roll } from "#lib/roll.ts";
  import Digit from "./Digit.svelte";

  type Props = {
    value: number;
    /** Text that follows the number belongs in here, or it jumps when the number gets longer. */
    format?: (value: number) => string;
    /** Milliseconds before the first roll, where something around it has to appear first. */
    delay?: number;
  };
  /** Its digits roll up from 0 when it scrolls into view, and later to each new number. */
  let { value, format = count, delay = 0 }: Props = $props();

  let seen = $state(false);
  /** Digits that come later belong to a longer number and do not start at 0. */
  let started = $state(false);

  const glyphs = $derived(Array.from({ length: 10 }, (_, digit) => count(digit)));
  const cells = $derived(cellsOf(format(value), glyphs));

  $effect(() => {
    started = seen;
  });

  function whenSeen(node: Element) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      seen = true;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }

  function column(node: Element) {
    const width = Number.parseFloat(getComputedStyle(node).width);
    return {
      ...roll,
      // Taller than the line, which cuts off the tails of letters.
      css: (t: number, u: number) =>
        `width: ${t * width}px; opacity: ${1 - 1.4 * u}; filter: ${blur(u)}; clip-path: inset(-1em 0)`,
    };
  }
</script>

<span class="inline-block whitespace-nowrap tabular-nums" {@attach whenSeen}>
  {#if seen && !prefersReducedMotion.current}
    {#each cells as cell (cell.key)}
      <span class="inline-flex justify-end" transition:column>
        {#if cell.digit < 0}
          <span class="whitespace-pre">{cell.sign}</span>
        {:else}
          <Digit
            digit={cell.digit}
            {value}
            {glyphs}
            from={started ? cell.digit : 0}
            delay={started ? 0 : delay}
          />
        {/if}
      </span>
    {/each}
  {:else}
    <span class={seen ? "" : "count-waiting"}>{format(value)}</span>
  {/if}
</span>
