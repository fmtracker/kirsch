<script lang="ts">
  import { untrack } from "svelte";
  import { Tween } from "svelte/motion";
  import { blur, roll } from "#lib/roll.ts";

  type Props = {
    digit: number;
    /** The whole number. A larger one rolls up, a smaller one down. */
    value: number;
    glyphs: string[];
    /** The digit it shows first. */
    from: number;
    delay: number;
  };
  let { digit, value, glyphs, from, delay }: Props = $props();

  /** Goes on past 9, so that 9 rolls up to 0 as 10. */
  const at = new Tween(
    untrack(() => from),
    roll,
  );
  const rolling = $derived(at.current !== at.target);
  let start = $state(0);
  /** Sharp where it leaves and where it lands. */
  const strength = $derived(
    Math.min(1, 2 * Math.abs(at.current - start), 2 * Math.abs(at.target - at.current)),
  );
  let shown = untrack(() => from);
  let last = 0;

  const turn = (steps: number) => ((steps % 10) + 10) % 10;

  $effect.pre(() => {
    const up = value > last;
    last = value;
    if (digit === shown) return;
    shown = digit;
    untrack(() => {
      const now = at.current;
      start = now;
      const to = up ? now + turn(digit - now) : now - turn(now - digit);
      void at.set(Math.round(to), { delay });
    });
  });
</script>

<!-- The real digit is always there, for screen readers and to keep the width. -->
<span class="inline-block" style:filter={rolling ? blur(strength) : null}>
  <!-- Inside of the blur, which the mask would cut off at the sides. -->
  <span class={["relative inline-block", rolling && "mask-y-from-80%"]}>
    <span class={rolling ? "opacity-0" : ""}>{glyphs[digit]}</span>{#if rolling}
      <span
        class="absolute inset-x-0 top-0 text-center whitespace-pre"
        style:translate="0 {(turn(at.current) / -11) * 100}%"
        aria-hidden="true"
      >
        {[...glyphs, glyphs[0]].join("\n")}
      </span>
    {/if}
  </span>
</span>
