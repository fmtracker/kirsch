<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import ToTop from "phosphor-svelte/lib/ArrowLineUpIcon";
  import Up from "phosphor-svelte/lib/ArrowUpIcon";
  import Down from "phosphor-svelte/lib/ArrowDownIcon";
  import ToEnd from "phosphor-svelte/lib/ArrowLineDownIcon";
  import Trash from "phosphor-svelte/lib/TrashIcon";
  import { refreshAll } from "$app/navigation";
  import Ellipsis from "phosphor-svelte/lib/DotsThreeIcon";
  import GripVertical from "phosphor-svelte/lib/DotsSixVerticalIcon";
  import { call, messageOf } from "#lib/api.ts";
  import { duration } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";
  import type { Playlist } from "#lib/server/femme/schemas.ts";
  import { tip } from "#lib/tip.ts";
  import Art from "./Art.svelte";
  import Avatar from "./Avatar.svelte";

  let { playlist, editable }: { playlist: Playlist; editable: boolean } = $props();

  const id = $props.id();
  const item =
    "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-small text-silver hover:bg-ash";
  const tracks = $derived(playlist.tracks);

  let dragged = $state<number | null>(null);
  let over = $state<number | null>(null);
  /** The track whose menu was opened last. Only that menu is made. */
  let menu = $state<number | null>(null);

  async function change(method: string, track: number, body?: unknown) {
    document.getElementById(`${id}-${track}`)?.hidePopover();
    try {
      await call(method, `/api/playlists/${playlist.id}/tracks/${track}`, body);
      await refreshAll();
    } catch (cause) {
      toast(messageOf(cause), "error");
    }
  }
  const move = (track: number, position: number) => change("PATCH", track, { position });

  function drop(event: DragEvent, index: number) {
    if (dragged === null) return;
    event.preventDefault();
    if (dragged !== index) void move(tracks[dragged]!.id, index + 1);
    dragged = over = null;
  }
</script>

<ol class="flex flex-col">
  {#each tracks as track, index (track.id)}
    {const places = $derived([
      { name: "Move to the top", icon: ToTop, to: 1, off: index === 0 },
      { name: "Move up", icon: Up, to: index, off: index === 0 },
      { name: "Move down", icon: Down, to: index + 2, off: index === tracks.length - 1 },
      { name: "Move to the end", icon: ToEnd, to: tracks.length, off: index === tracks.length - 1 },
    ])}
    <li
      class={[
        "group flex items-center gap-3 rounded-lg border-y-2 border-transparent px-2 py-1.5 hover:bg-graphite",
        dragged === index && "opacity-40",
        dragged !== null &&
          over === index &&
          (index < dragged ? "border-t-accent" : index > dragged && "border-b-accent"),
      ]}
      draggable={editable ? "true" : undefined}
      ondragstart={(event) => {
        dragged = index;
        event.dataTransfer?.setDragImage(event.currentTarget, 24, 24);
      }}
      ondragover={(event) => {
        if (dragged === null) return;
        event.preventDefault();
        over = index;
      }}
      ondrop={(event) => drop(event, index)}
      ondragend={() => (dragged = over = null)}
    >
      <span class="flex w-7 shrink-0 items-center justify-end text-small text-smoke tabular-nums">
        {#if editable}
          <GripVertical
            weight="bold"
            size={16}
            aria-hidden="true"
            class="hidden cursor-grab [@media(hover:hover)]:group-hover:block"
          />
        {/if}
        <span class={editable ? "[@media(hover:hover)]:group-hover:hidden" : ""}>{index + 1}</span>
      </span>
      <Art kind="tracks" id={track.id} size={40} />
      <p class="min-w-0 flex-1 truncate">
        <a class="quiet-link text-white" href="/track/{track.id}" draggable="false">
          {track.title}
        </a>
        <span class="block truncate text-small text-cloud">
          <a class="quiet-link" href="/artist/{track.artist.id}" draggable="false">
            {track.artist.name}
          </a>
        </span>
      </p>
      {#if playlist.members.length > 0 && track.added_by}
        <a
          href="/user/{track.added_by.username}"
          aria-label="Added by {nameOf(track.added_by)}"
          draggable="false"
          {@attach tip(`Added by ${nameOf(track.added_by)}`)}
        >
          <Avatar person={track.added_by} size={24} />
        </a>
      {/if}
      <span class="hidden w-12 text-right text-small text-smoke tabular-nums sm:inline">
        {track.duration_ms === null ? "" : duration(track.duration_ms)}
      </span>
      {#if editable}
        <button
          type="button"
          popovertarget="{id}-{track.id}"
          aria-label="Change {track.title}"
          class="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-button text-smoke hover:bg-ash hover:text-white"
        >
          <Ellipsis weight="bold" size={18} aria-hidden="true" />
        </button>
        <div
          id="{id}-{track.id}"
          popover="auto"
          class="popup w-48 [position-area:bottom_span-left]"
          onbeforetoggle={(event) => {
            if (event.newState === "open") menu = track.id;
          }}
          {@attach (popup) => {
            // Opened before this script came.
            if (popup.matches(":popover-open")) menu = track.id;
          }}
        >
          {#if menu === track.id}
            {#each places as place (place.name)}
              {#if !place.off}
                <button type="button" class={item} onclick={() => move(track.id, place.to)}>
                  <place.icon size={18} class="shrink-0 text-smoke" aria-hidden="true" />{
                    place.name
                  }
                </button>
              {/if}
            {/each}
            <button
              type="button"
              class={[item, "text-fault!"]}
              onclick={() => change("DELETE", track.id)}
            >
              <Trash size={18} class="shrink-0" aria-hidden="true" />Remove
            </button>
          {/if}
        </div>
      {/if}
    </li>
  {/each}
</ol>
