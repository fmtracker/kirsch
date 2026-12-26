<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = { label: string; value: string; note?: string | null; children?: Snippet };
  let { label, value, note, children }: Props = $props();
</script>

<div>
  <dt class="text-small text-smoke">{label}</dt>
  <dd class="text-title font-medium wrap-normal text-white tabular-nums">{value}</dd>
  {#if note}
    <dd class="text-caption text-smoke">{note}</dd>
  {/if}
  {#if children}
    <dd>{@render children()}</dd>
  {/if}
</div>
