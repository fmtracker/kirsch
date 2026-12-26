<script lang="ts">
  type Props = { now: number; before: number; span: string };
  let { now, before, span }: Props = $props();

  const change = $derived(before === 0 ? null : Math.round(((now - before) / before) * 100));
</script>

<span class="text-caption text-smoke tabular-nums">
  {#if change === null}
    Nothing in the {span} before
  {:else if change === 0}
    The same as the {span} before
  {:else}
    {Math.abs(change)}% {change > 0 ? "more" : "less"} than the {span} before
  {/if}
</span>
