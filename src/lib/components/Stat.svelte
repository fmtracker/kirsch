<script lang="ts">
  type Props = { label: string; value: string; note?: string | null };
  let { label, value, note }: Props = $props();
</script>

<div>
  <dt class="text-small text-smoke">{label}</dt>
  <dd class="text-title font-medium wrap-normal text-white tabular-nums">{value}</dd>
  {#if note}
    <dd class="text-caption text-smoke">{note}</dd>
  {/if}
</div>
