<script lang="ts">
  import Plus from "phosphor-svelte/lib/PlusIcon";
  import Title from "#lib/components/Title.svelte";
  import Playlists from "phosphor-svelte/lib/PlaylistIcon";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import PlaylistGrid from "#lib/components/PlaylistGrid.svelte";
  import PlaylistForm from "#lib/components/PlaylistForm.svelte";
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
        <Plus weight="bold" size={16} aria-hidden="true" />New playlist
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
    <PlaylistGrid playlists={data.playlists} username={data.profile.username} />
  {/if}
</div>

{#if canCreate}
  <dialog
    bind:this={dialog}
    aria-label="New playlist"
    class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 shadow-raised"
  >
    <h2 class="mb-4">New playlist</h2>
    <PlaylistForm action="?/create" save="Create" oncancel={() => dialog?.close()} />
  </dialog>
{/if}
