<script lang="ts">
  import type { Pins } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";

  let { albums }: { albums: Pins["albums"] } = $props();
</script>

<div class="@container">
  <ul class="grid grid-cols-2 gap-x-4 gap-y-6 @xl:grid-cols-4 @4xl:grid-cols-6">
    {#each albums as album (album.id)}
      <li class="min-w-0">
        <a href="/album/{album.id}" class="group block" title={album.title}>
          <Art kind="albums" id={album.id} size={180} fluid />
          <span class="mt-2 block truncate font-medium text-white group-hover:underline">
            {album.title}
          </span>
        </a>
        <a class="quiet-link block truncate text-small text-cloud" href="/artist/{album.artist.id}">
          {album.artist.name}
        </a>
        {#if album.note}
          <p class="mt-1 text-small wrap-anywhere whitespace-pre-line" dir="auto">{album.note}</p>
        {/if}
      </li>
    {/each}
  </ul>
</div>
