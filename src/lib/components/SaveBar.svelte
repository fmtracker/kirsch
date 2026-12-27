<script lang="ts">
  import { type BeforeNavigate, beforeNavigate, goto } from "$app/navigation";
  import { prefersReducedMotion } from "svelte/motion";
  import { fly } from "svelte/transition";
  import type { Draft } from "#lib/draft.svelte.ts";
  import Button from "./Button.svelte";

  /** Stands in the form of the draft. Shows at the bottom of the window while there are changes. */
  type Props = { draft: Pick<Draft<never>, "dirty" | "saved" | "busy" | "error" | "reset"> };
  let { draft }: Props = $props();

  const id = $props.id();
  let warning: HTMLDialogElement;
  /** Where someone was going when the warning stopped them. */
  let next: BeforeNavigate | null = null;
  let sure = false;

  beforeNavigate((navigation) => {
    // What is being saved may load this page again.
    if (!draft.dirty || draft.busy || sure) return;
    if (navigation.to?.url.pathname === navigation.from?.url.pathname) return;
    navigation.cancel();
    // The browser asks by itself before it closes the page.
    if (navigation.type === "leave") return;
    next = navigation;
    warning.showModal();
  });

  function leave() {
    sure = true;
    warning.close();
    if (next?.type === "popstate") history.go(next.delta);
    else if (next?.willUnload) location.assign(next.to!.url);
    else if (next?.to) void goto(next.to.url);
  }
</script>

<!-- Not a form, as it stands in one. -->
<dialog
  bind:this={warning}
  aria-labelledby="{id}-title"
  class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 shadow-raised"
>
  <div class="flex flex-col gap-4">
    <h2 id="{id}-title">Leave without saving?</h2>
    <p class="text-small text-silver">What you changed on this page will be lost.</p>
    <div class="flex flex-wrap justify-end gap-2">
      <Button variant="ghost" onclick={() => warning.close()}>Stay here</Button>
      <Button variant="danger" onclick={leave}>Leave without saving</Button>
    </div>
  </div>
</dialog>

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
