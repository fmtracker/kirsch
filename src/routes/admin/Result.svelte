<script lang="ts">
  import { page } from "$app/state";
  import Notice from "#lib/components/Notice.svelte";

  /** What came of the last action, where `of` names the part of the page it belongs to. */
  let { of }: { of: string } = $props();

  const form = $derived(page.form as { of?: string; done?: string; message?: string } | null);
</script>

{#if form?.of === of}
  {#if form.message}
    <Notice tone="error">{form.message}</Notice>
  {:else if form.done}
    <Notice>{form.done}</Notice>
  {/if}
{/if}
