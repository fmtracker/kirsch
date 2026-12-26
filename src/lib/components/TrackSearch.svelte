<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import Plus from "@tabler/icons-svelte-runes/icons/plus";
  import { call, messageOf } from "#lib/api.ts";
  import Art from "./Art.svelte";
  import Button from "./Button.svelte";

  /** Finds tracks to put into a playlist. */
  let { playlist, has }: { playlist: number; has: Set<number> } = $props();

  type Found = { id: number; name: string; artist?: { id: number; name: string } };

  let q = $state("");
  let found = $state<Found[] | null>(null);
  let error = $state("");

  $effect(() => {
    const text = q.trim();
    if (!text) {
      found = null;
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const answer = (await call(
          "GET",
          `/api/tracks?${new URLSearchParams({ q: text })}`,
        )) as Found[];
        if (current) [found, error] = [answer, ""];
      } catch (cause) {
        if (current) error = messageOf(cause);
      }
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  });

  async function add(track: number) {
    error = "";
    try {
      await call("PUT", `/api/playlists/${playlist}/tracks/${track}`);
      await refreshAll();
    } catch (cause) {
      error = messageOf(cause);
    }
  }
</script>

<div class="flex flex-col gap-3">
  <input
    class="input max-w-md"
    type="search"
    bind:value={q}
    aria-label="Find tracks to add"
    placeholder="Find tracks to add"
    autocomplete="off"
  />
  {#if error}<p class="text-small text-fault" role="alert">{error}</p>{/if}
  {#if found}
    <ul class="card" aria-label="Found tracks">
      {#each found as track (track.id)}
        <li class="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-graphite">
          <Art kind="artists" id={track.artist?.id} size={40} />
          <span class="min-w-0 flex-1 truncate text-white">
            {track.name}
            <span class="block truncate text-small text-cloud">{track.artist?.name}</span>
          </span>
          {#if has.has(track.id)}
            <span class="px-3 text-small text-smoke">Added</span>
          {:else}
            <Button small onclick={() => add(track.id)} aria-label="Add {track.name}">
              <Plus size={16} aria-hidden="true" />Add
            </Button>
          {/if}
        </li>
      {:else}
        <li class="text-small text-cloud">No track found. Only music somebody played is here.</li>
      {/each}
    </ul>
  {/if}
</div>
