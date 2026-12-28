<script lang="ts">
  import ListPlus from "@tabler/icons-svelte-runes/icons/playlist-add";
  import { page } from "$app/state";
  import { call, messageOf } from "#lib/api.ts";
  import Button from "./Button.svelte";

  type Props = {
    track: { id: number; title: string };
    /** Without its own button; `open` shows it. */
    hidden?: boolean;
  };
  let { track, hidden = false }: Props = $props();

  type Choice = { id: number; title: string; has: boolean };

  const id = $props.id();
  const canCreate = $derived(page.data.site.features.playlists);
  let dialog: HTMLDialogElement;
  let choices = $state<Choice[] | null>(null);
  let title = $state("");
  let error = $state("");
  let busy = $state(false);

  export function open() {
    choices = null;
    title = "";
    dialog.showModal();
    void attempt(load);
  }

  async function load() {
    choices = (await call("GET", `/api/playlists?track=${track.id}`)) as Choice[];
  }

  async function attempt(work: () => Promise<void>) {
    busy = true;
    error = "";
    try {
      await work();
    } catch (cause) {
      error = messageOf(cause);
    } finally {
      busy = false;
    }
  }

  const toggle = (choice: Choice) =>
    attempt(async () => {
      await call(choice.has ? "DELETE" : "PUT", `/api/playlists/${choice.id}/tracks/${track.id}`);
      choice.has = !choice.has;
    });

  function create(event: SubmitEvent) {
    event.preventDefault();
    void attempt(async () => {
      const made = (await call("POST", "/api/playlists", { title })) as { id: number };
      title = "";
      await call("PUT", `/api/playlists/${made.id}/tracks/${track.id}`).finally(load);
    });
  }
</script>

{#if !hidden}
  <Button onclick={open}><ListPlus size={18} aria-hidden="true" />Add to playlist</Button>
{/if}
<dialog
  bind:this={dialog}
  aria-labelledby="{id}-title"
  class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 text-left shadow-raised"
>
  <div class="flex flex-col gap-4">
    <h2 id="{id}-title">Add {track.title} to a playlist</h2>
    {#if choices && choices.length > 0}
      <ul class="flex max-h-72 flex-col overflow-y-auto">
        {#each choices as choice (choice.id)}
          <li>
            <label
              class="flex items-center gap-3 rounded-lg px-2 py-2 text-white hover:bg-graphite"
            >
              <!-- The answer decides, so a failed change does not look like one. -->
              <input
                type="checkbox"
                checked={choice.has}
                disabled={busy}
                onclick={(event) => {
                  event.preventDefault();
                  void toggle(choice);
                }}
              />
              <span class="truncate">{choice.title}</span>
            </label>
          </li>
        {/each}
      </ul>
    {:else if choices}
      <p class="text-small text-cloud">
        {canCreate
          ? "You have no playlists yet. Make the first one."
          : "You have no playlists, and new ones are turned off for now."}
      </p>
    {:else if busy}
      <p class="text-small text-cloud" role="status">Loading</p>
    {/if}
    {#if canCreate}
      <form onsubmit={create} class="flex gap-2">
        <input
          class="input"
          bind:value={title}
          aria-label="Title of a new playlist"
          placeholder="New playlist"
          maxlength={100}
          autocomplete="off"
        />
        <Button type="submit" disabled={busy || !title.trim()}>Create</Button>
      </form>
    {/if}
    {#if error}<p class="text-small text-fault" role="alert">{error}</p>{/if}
    <div class="flex justify-end">
      <Button variant="ghost" onclick={() => dialog.close()}>Done</Button>
    </div>
  </div>
</dialog>
