<script lang="ts">
  import { page } from "$app/state";
  import Button from "#lib/components/Button.svelte";
  import { withQuery } from "#lib/page.ts";

  /** Goes on in a list. `next` is what femme gave for the page after this one. */
  let { next }: { next: number | null } = $props();
</script>

<div class="flex justify-center gap-3">
  {#if page.url.searchParams.has("before")}
    <Button href={withQuery(page.url, { before: null })} variant="ghost">Newest</Button>
  {/if}
  {#if next}
    <Button href={withQuery(page.url, { before: next })}>Older</Button>
  {/if}
</div>
