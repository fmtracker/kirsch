<script lang="ts">
  import { tick } from "svelte";
  import { toast } from "#lib/toast.ts";
  import PlaylistAdd from "phosphor-svelte/lib/ListPlusIcon";
  import Pencil from "phosphor-svelte/lib/PencilSimpleIcon";
  import Replace from "phosphor-svelte/lib/SwapIcon";
  import Trash from "phosphor-svelte/lib/TrashIcon";
  import { refreshAll } from "$app/navigation";
  import Ellipsis from "phosphor-svelte/lib/DotsThreeIcon";
  import type { Scrobble } from "#lib/server/femme/schemas.ts";
  import AddToPlaylist from "./AddToPlaylist.svelte";
  import Art from "./Art.svelte";
  import Button from "./Button.svelte";
  import Confirm from "./Confirm.svelte";
  import Field from "./Field.svelte";
  import LoveButton from "./LoveButton.svelte";
  import Time from "./Time.svelte";

  type Props = {
    play: Scrobble;
    now: number;
    timeZone: string;
    /** The visitor's own play, which they may love and change. */
    owner?: boolean;
  };
  let { play, now, timeZone, owner = false }: Props = $props();

  const id = $props.id();
  const item =
    "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-small text-silver hover:bg-ash";

  let menu = $state<HTMLElement>();
  let editor = $state<HTMLDialogElement>();
  let removal = $state<Confirm>();
  let adder = $state<AddToPlaylist>();
  let opened = $state(false);
  let used = $state(false);
  let artist = $state("");
  let title = $state("");
  let album = $state("");
  let albumArtist = $state("");
  let busy = $state(false);

  const correction = $derived(
    `/settings/corrections?${new URLSearchParams({ kind: "tracks", artist: play.artist.name, title: play.track.title })}`,
  );

  async function request(method: string, body?: unknown) {
    const response = await fetch(`/api/scrobbles/${play.id}`, {
      method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : null,
    }).catch(() => null);
    if (!response) throw new Error("Could not reach the site");
    if (!response.ok) {
      const answer: { message?: string } | null = await response.json().catch(() => null);
      throw new Error(answer?.message ?? "Something broke on our side");
    }
  }

  /** From the menu to a dialog. A page has fifty rows, so both are only made on their first use. */
  async function choose(open: () => void) {
    menu?.hidePopover();
    used = true;
    await tick();
    open();
  }

  function edit() {
    artist = play.artist.name;
    title = play.track.title;
    album = play.album?.title ?? "";
    albumArtist = "";
    editor?.showModal();
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const changes: Record<string, string> = {};
    if (artist !== play.artist.name) changes.artist = artist;
    if (title !== play.track.title) changes.title = title;
    if (album !== (play.album?.title ?? "")) changes.album = album;
    if (albumArtist) changes.album_artist = albumArtist;
    if (Object.keys(changes).length === 0) return editor?.close();
    busy = true;
    try {
      await request("PATCH", changes);
      editor?.close();
      await refreshAll();
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : "Something broke on our side", "error");
    } finally {
      busy = false;
    }
  }

  async function remove() {
    await request("DELETE");
    await refreshAll();
  }
</script>

<li class="flex items-center gap-1 rounded-lg py-2 hover:bg-graphite sm:gap-3 sm:px-2">
  <Art
    class="mr-2 sm:mr-0"
    kind={play.album ? "albums" : "artists"}
    id={play.album?.id ?? play.artist.id}
    cover={play.cover}
    size={44}
  />
  <div class="grid min-w-0 flex-1 items-center gap-x-4 md:grid-cols-[1fr_1fr]">
    <p class="truncate">
      <a class="quiet-link text-white" href="/track/{play.track.id}">{play.track.title}</a>
      <span class="block truncate text-small text-cloud">
        <a class="quiet-link" href="/artist/{play.artist.id}">{play.artist.name}</a>
      </span>
    </p>
    <p class="hidden truncate text-small text-cloud md:block">
      {#if play.album}
        <a class="quiet-link" href="/album/{play.album.id}">{play.album.title}</a>
      {/if}
    </p>
  </div>
  {#if owner}
    <LoveButton kind="tracks" id={play.track.id} loved={play.track.loved} name={play.track.title} />
  {/if}
  <span class="w-14 shrink-0 text-right text-caption text-smoke tabular-nums sm:w-24">
    <Time at={play.listened_at} {now} {timeZone} />
  </span>
  {#if owner}
    <button
      type="button"
      popovertarget="{id}-menu"
      aria-label="Change this play of {play.track.title}"
      class="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-button text-smoke hover:bg-ash hover:text-white"
    >
      <Ellipsis weight="bold" size={18} aria-hidden="true" />
    </button>
    <div
      bind:this={menu}
      id="{id}-menu"
      popover="auto"
      class="popup w-56 [position-area:bottom_span-left]"
      onbeforetoggle={() => (opened = true)}
      {@attach (menu) => {
        // Opened before this script came.
        if (menu.matches(":popover-open")) opened = true;
      }}
    >
      {#if opened}
        <button type="button" class={item} onclick={() => choose(() => adder?.open())}>
          <PlaylistAdd size={18} class="shrink-0 text-smoke" aria-hidden="true" />Add to playlist
        </button>
        <button type="button" class={item} onclick={() => choose(edit)}>
          <Pencil size={18} class="shrink-0 text-smoke" aria-hidden="true" />Edit
        </button>
        <a class={item} href={correction}>
          <Replace size={18} class="shrink-0 text-smoke" aria-hidden="true" />Always correct this
          name
        </a>
        <button
          type="button"
          class={[item, "text-fault!"]}
          onclick={() => choose(() => removal?.open())}
        >
          <Trash size={18} class="shrink-0" aria-hidden="true" />Delete
        </button>
      {/if}
    </div>
    {#if used}
      <dialog
        bind:this={editor}
        aria-labelledby="{id}-edit"
        class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 text-left shadow-raised"
      >
        <form onsubmit={save} class="flex flex-col gap-4">
          <h2 id="{id}-edit">Edit this play</h2>
          <Field label="Artist" bind:value={artist} required />
          <Field label="Track" bind:value={title} required />
          <Field label="Album" bind:value={album} hint="Empty for none" />
          <Field
            label="Album artist"
            bind:value={albumArtist}
            hint="Only when it differs from the artist"
          />
          <div class="flex justify-end gap-2">
            <Button variant="ghost" onclick={() => editor?.close()}>Cancel</Button>
            <Button type="submit" variant="secondary" {busy}>Save</Button>
          </div>
        </form>
      </dialog>
      <AddToPlaylist bind:this={adder} track={play.track} hidden />
      <Confirm bind:this={removal} title="Delete this play?" confirm="Delete" onconfirm={remove}>
        {play.track.title} by {play.artist.name} is removed from your history for good.
      </Confirm>
    {/if}
  {/if}
</li>
