<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";

  type Props = {
    title: string;
    confirm: string;
    /** A word to type before the button works. */
    word?: string;
    onconfirm: () => Promise<void> | void;
    children: Snippet;
  };
  let { title, confirm, word, onconfirm, children }: Props = $props();

  const id = $props.id();
  let dialog: HTMLDialogElement;
  let typed = $state("");
  let busy = $state(false);

  export function open() {
    typed = "";
    dialog.showModal();
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (word && typed.trim() !== word) return;
    busy = true;
    try {
      await onconfirm();
      dialog.close();
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : "Something broke on our side", "error");
    } finally {
      busy = false;
    }
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="{id}-title"
  class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 shadow-raised"
>
  <form onsubmit={submit} class="flex flex-col gap-4">
    <h2 id="{id}-title">{title}</h2>
    <div class="text-small text-silver">{@render children()}</div>
    {#if word}
      <label class="flex flex-col gap-1 text-small text-white">
        Type {word} to confirm
        <input
          class="input"
          bind:value={typed}
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
      </label>
    {/if}
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={() => dialog.close()}>Cancel</Button>
      <Button type="submit" variant="danger" {busy} disabled={word ? typed.trim() !== word : false}>
        {confirm}
      </Button>
    </div>
  </form>
</dialog>
