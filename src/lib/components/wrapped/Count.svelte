<script lang="ts">
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion, Tween } from "svelte/motion";
  import { count } from "#lib/format.ts";

  let { value }: { value: number } = $props();

  const shown = new Tween(0, { easing: cubicOut });
  $effect(() => {
    void shown.set(value, { duration: prefersReducedMotion.current ? 0 : 1600 });
  });
</script>

<span aria-hidden="true">{count(Math.round(shown.current))}</span><span class="sr-only">
  {count(value)}
</span>
