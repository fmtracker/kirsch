<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { fly } from "svelte/transition";
  import type { Draft } from "#lib/draft.svelte.ts";
  import Button from "./Button.svelte";

  /** Stands in the form of the draft. Shows at the bottom of the window while there are changes. */
  type Props = { draft: Pick<Draft<never>, "dirty" | "saved" | "busy" | "error" | "reset"> };
  let { draft }: Props = $props();
</script>

{#if draft.dirty || draft.saved}
  <div
    class="save-bar fixed inset-x-4 bottom-4 z-10 mx-auto flex max-w-xl flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-2xl bg-graphite p-3 pl-5 shadow-raised"
    transition:fly={{ y: 96, duration: prefersReducedMotion.current ? 0 : 260 }}
  >
    {#if draft.dirty}
      <p
        class={[
          "min-w-0 flex-1 text-small max-sm:basis-full",
          draft.error ? "text-fault" : "text-white",
        ]}
        role={draft.error ? "alert" : "status"}
      >
        {draft.error || "You have unsaved changes"}
      </p>
      <Button variant="ghost" disabled={draft.busy} onclick={draft.reset}>Reset</Button>
      <Button type="submit" variant="primary" busy={draft.busy}>Save changes</Button>
    {:else}
      <p class="flex min-h-11 flex-1 items-center text-small text-white" role="status">Saved</p>
    {/if}
  </div>
{/if}
<noscript><Button type="submit">Save changes</Button></noscript>

<style>
  /* What is focused is not left behind the bar. */
  :global(html:has(.save-bar)) {
    scroll-padding-bottom: 112px;
  }
</style>
