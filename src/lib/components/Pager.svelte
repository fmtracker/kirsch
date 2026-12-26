<script lang="ts">
  import { page } from "$app/state";
  import { withQuery } from "#lib/page.ts";
  import Button from "./Button.svelte";

  let { current, more }: { current: number; more: boolean } = $props();
</script>

{#if current > 1 || more}
  <nav aria-label="Pages" class="flex items-center justify-center gap-3">
    {#if current > 1}
      <Button href={withQuery(page.url, { page: current === 2 ? null : current - 1 })}>
        Previous
      </Button>
    {/if}
    <span class="text-small text-smoke tabular-nums">Page {current}</span>
    {#if more}
      <Button href={withQuery(page.url, { page: current + 1 })}>Next</Button>
    {/if}
  </nav>
{/if}
