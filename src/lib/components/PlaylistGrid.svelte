<script lang="ts">
  import Lock from "phosphor-svelte/lib/LockIcon";
  import { plural } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";
  import type { PlaylistSummary } from "#lib/server/femme/schemas.ts";
  import PlaylistArt from "./PlaylistArt.svelte";

  /** `username` is whose list it is, so only others are named. */
  let { playlists, username }: { playlists: PlaylistSummary[]; username: string } = $props();
</script>

<div class="@container">
  <ul class="grid grid-cols-2 gap-5 @xl:grid-cols-3 @4xl:grid-cols-5">
    {#each playlists as playlist (playlist.id)}
      <li class="min-w-0">
        <a href="/playlist/{playlist.id}" tabindex="-1" aria-hidden="true">
          <PlaylistArt artists={playlist.artists} class="w-full" />
        </a>
        <p class="mt-2 flex items-center gap-2 font-medium text-white">
          <a class="quiet-link truncate" href="/playlist/{playlist.id}">{playlist.title}</a>
          {#if playlist.is_private}
            <Lock size={14} class="shrink-0 text-smoke" aria-label="Private" />
          {/if}
        </p>
        <p class="truncate text-small text-cloud">
          {plural(playlist.tracks, "track")}{#if playlist.owner.username !== username}
            , by
            <a class="quiet-link" href="/user/{playlist.owner.username}">
              {nameOf(playlist.owner)}
            </a>
          {/if}
        </p>
      </li>
    {/each}
  </ul>
</div>
