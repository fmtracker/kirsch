<script lang="ts">
  import Plus from "@tabler/icons-svelte-runes/icons/plus";
  import Title from "#lib/components/Title.svelte";
  import Playlists from "@tabler/icons-svelte-runes/icons/playlist";
  import Lock from "@tabler/icons-svelte-runes/icons/lock";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import PlaylistArt from "#lib/components/PlaylistArt.svelte";
  import PlaylistForm from "#lib/components/PlaylistForm.svelte";
  import { plural } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";

  let { data, form } = $props();

  let dialog = $state<HTMLDialogElement>();
  const name = $derived(nameOf(data.profile));
  const canCreate = $derived(data.own && data.site.features.playlists);
</script>

<Head title="{name}: playlists" description="The playlists of {name}." />

<div class="flex flex-col gap-5">
  <div class="flex items-center justify-between gap-3">
    <Title icon={Playlists}>Playlists</Title>
    {#if canCreate}
      <Button variant="primary" small onclick={() => dialog?.showModal()}>
        <Plus size={16} aria-hidden="true" />New playlist
      </Button>
    {/if}
  </div>
  {#if data.own && !canCreate}
    <p class="text-small text-cloud">New playlists are turned off for now.</p>
  {/if}
  {#if data.playlists.length === 0}
    <Empty>
      {canCreate
        ? "No playlists yet. Make one, and invite friends to fill it with you."
        : "No playlists yet."}
    </Empty>
  {:else}
    <ul class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
      {#each data.playlists as playlist (playlist.id)}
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
            {plural(playlist.tracks, "track")}{#if
              playlist.owner.username !== data.profile.username
            }
              , by
              <a class="quiet-link" href="/user/{playlist.owner.username}">
                {nameOf(playlist.owner)}
              </a>
            {/if}
          </p>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if canCreate}
  <dialog
    bind:this={dialog}
    aria-label="New playlist"
    class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 shadow-raised"
  >
    <h2 class="mb-4">New playlist</h2>
    <PlaylistForm
      action="?/create"
      save="Create"
      message={form?.message ?? null}
      oncancel={() => dialog?.close()}
    />
  </dialog>
{/if}
