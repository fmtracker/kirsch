<script lang="ts">
  import type { Snippet } from "svelte";
  import { count } from "#lib/format.ts";
  import Count from "./Count.svelte";

  type Props = {
    label: string;
    /** A number counts up. */
    value: number | string;
    before?: string;
    unit?: string;
    /** The number with its unit, when a unit alone does not do. */
    format?: (value: number) => string;
    note?: string | null;
    children?: Snippet;
  };
  let { label, value, before = "", unit = "", format, note, children }: Props = $props();

  const written = $derived(format ?? ((number: number) => count(number) + unit));
</script>

<div>
  <dt class="text-small text-smoke">{label}</dt>
  <dd class="text-title font-medium wrap-normal text-white tabular-nums">
    {#if typeof value === "number"}
      {before}<Count {value} format={written} />
    {:else}
      {value}
    {/if}
  </dd>
  {#if note}
    <dd class="text-caption text-smoke">{note}</dd>
  {/if}
  {#if children}
    <dd>{@render children()}</dd>
  {/if}
</div>
