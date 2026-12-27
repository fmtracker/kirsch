<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Icon } from "#lib/icon.ts";
  import { count } from "#lib/format.ts";
  import Count from "./Count.svelte";

  type Props = {
    label: string;
    icon?: Icon;
    /** A number counts up. */
    value: number | string;
    before?: string;
    unit?: string;
    /** The number with its unit, when a unit alone does not do. */
    format?: (value: number) => string;
    note?: string | null;
    children?: Snippet;
  };
  let {
    label,
    icon: Mark,
    value,
    before = "",
    unit = "",
    format,
    note,
    children,
  }: Props = $props();

  const written = $derived(format ?? ((number: number) => count(number) + unit));
</script>

<div>
  <dt class="flex items-center gap-1.5 text-small text-smoke">
    {#if Mark}<Mark size={16} aria-hidden="true" />{/if}{label}
  </dt>
  <dd class="text-title font-medium wrap-normal text-white tabular-nums">
    {#if typeof value === "number"}
      {before}<Count {value} format={written} />
    {:else}
      <span class="fade-up inline-block">{value}</span>
    {/if}
  </dd>
  {#if note}
    <dd class="text-caption text-smoke">{note}</dd>
  {/if}
  {#if children}
    <dd>{@render children()}</dd>
  {/if}
</div>
