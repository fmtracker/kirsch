<script lang="ts">
  import Pencil from "@tabler/icons-svelte-runes/icons/pencil";
  import Trash from "@tabler/icons-svelte-runes/icons/trash";
  import LinkIcon from "@tabler/icons-svelte-runes/icons/link";
  import LinkOff from "@tabler/icons-svelte-runes/icons/link-off";
  import UserPlus from "@tabler/icons-svelte-runes/icons/user-plus";
  import Title from "#lib/components/Title.svelte";
  import Music from "@tabler/icons-svelte-runes/icons/music";
  import { enhance } from "$app/forms";
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import Lock from "@tabler/icons-svelte-runes/icons/lock";
  import { call } from "#lib/api.ts";
  import Avatar from "#lib/components/Avatar.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import Button from "#lib/components/Button.svelte";
  import Confirm from "#lib/components/Confirm.svelte";
  import Copy from "#lib/components/Copy.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import PlaylistArt from "#lib/components/PlaylistArt.svelte";
  import PlaylistForm from "#lib/components/PlaylistForm.svelte";
  import PlaylistTracks from "#lib/components/PlaylistTracks.svelte";
  import TrackSearch from "#lib/components/TrackSearch.svelte";
  import { count, listeningTime, plural } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";

  let { data, form } = $props();

  let editor = $state<HTMLDialogElement>();
  let removal = $state<Confirm>();
  let farewell = $state<Confirm>();
  let deletion = $state<HTMLFormElement>();
  let leaving = $state("");

  const playlist = $derived(data.playlist);
  const owner = $derived(playlist.your_role === "owner");
  const artists = $derived([...new Set(playlist.tracks.map((track) => track.artist.id))]);
  const people = $derived([playlist.owner, ...playlist.members]);
  const length = $derived(
    playlist.tracks.reduce((total, track) => total + (track.duration_ms ?? 0), 0),
  );
  const time = $derived(
    listeningTime(
      length,
      playlist.tracks.filter((track) => track.duration_ms === null).length,
      playlist.tracks.length,
    ),
  );
  const invitation = $derived(
    playlist.invite && `${page.url.origin}/playlist/${playlist.id}?invite=${playlist.invite}`,
  );
  const message = $derived((form && "message" in form && form.message) || null);
  const editing = $derived(form && "of" in form && form.of === "update");

  async function leave() {
    await call("DELETE", `/api/playlists/${playlist.id}/members/${leaving}`);
    // Whoever left a private playlist may not see it any more.
    if (leaving === data.username) location.assign(`/user/${data.username}/playlists`);
    else await refreshAll();
  }
</script>

<Head
  title={playlist.title}
  description="A playlist by {nameOf(playlist.owner)} with {plural(
    playlist.tracks.length,
    'track',
  )}."
  image={artists[0] === undefined ? undefined : `/art/artists/${artists[0]}?size=large`}
/>

<div class="sections">
  <header class="relative flex flex-col items-start gap-6 md:flex-row md:items-center">
    {#if artists[0] !== undefined}<Backdrop kind="artists" id={artists[0]} />{/if}
    <PlaylistArt {artists} class="w-40 md:w-60" />
    <div class="flex min-w-0 flex-col gap-4">
      <div class="flex flex-col gap-2">
        <h1>{playlist.title}</h1>
        {#if playlist.description}
          <p class="max-w-prose whitespace-pre-line text-silver" dir="auto">
            {playlist.description}
          </p>
        {/if}
        <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-cloud">
          {#if playlist.is_private}<Lock size={14} aria-hidden="true" />Private ·{/if}
          {plural(playlist.tracks.length, "track")}
          {#if length > 0 && typeof time.value === "number"}
            · {time.before}{count(time.value)}{time.unit}
          {/if}
        </p>
      </div>
      <ul class="flex flex-wrap gap-x-5 gap-y-2" aria-label="People who keep it">
        {#each people as person, index (person.username)}
          <li class="flex items-center gap-2 text-small">
            <Avatar {person} size={28} />
            <a class="quiet-link text-white" href="/user/{person.username}">{nameOf(person)}</a>
            {#if index > 0 && (owner || person.username === data.username)}
              <button
                type="button"
                class="rounded-md px-1 text-caption text-smoke hover:text-fault"
                aria-label={
                  person.username === data.username
                    ? "Leave this playlist"
                    : `Remove ${nameOf(person)}`
                }
                onclick={() => {
                  leaving = person.username;
                  farewell?.open();
                }}
              >
                {person.username === data.username ? "Leave" : "Remove"}
              </button>
            {/if}
          </li>
        {/each}
      </ul>
      {#if owner}
        <div class="flex flex-wrap gap-2">
          <Button small onclick={() => editor?.showModal()}>
            <Pencil size={16} aria-hidden="true" />Edit
          </Button>
          <Button small variant="danger" onclick={() => removal?.open()}>
            <Trash size={16} aria-hidden="true" />Delete
          </Button>
        </div>
      {/if}
      {#if message && !editing}<Notice tone="error">{message}</Notice>{/if}
    </div>
  </header>

  {#if data.invited}
    <section class="card flex flex-wrap items-center justify-between gap-4">
      <p class="text-white">{nameOf(playlist.owner)} invites you to fill this playlist together.</p>
      {#if data.username}
        <form method="POST" action="?/join" {@attach enhance()}>
          <input type="hidden" name="invite" value={data.invited} />
          <Button type="submit" variant="primary">
            <UserPlus size={18} aria-hidden="true" />Join
          </Button>
        </form>
      {:else}
        <Button
          variant="primary"
          href="/login?{new URLSearchParams({ next: page.url.pathname + page.url.search })}"
        >
          Sign in to join
        </Button>
      {/if}
    </section>
  {/if}

  <section class="flex flex-col gap-5">
    <Title icon={Music}>Tracks</Title>
    {#if playlist.your_role}
      <TrackSearch playlist={playlist.id} has={new Set(playlist.tracks.map((track) => track.id))} />
    {/if}
    {#if playlist.tracks.length === 0}
      <Empty>Nothing in it yet.</Empty>
    {:else}
      <div class="card">
        <PlaylistTracks {playlist} editable={playlist.your_role !== null} />
      </div>
    {/if}
  </section>

  {#if owner}
    <section class="flex flex-col gap-3">
      <Title icon={UserPlus}>Invite people</Title>
      <div class="card flex flex-col items-start gap-4">
        {#if invitation}
          <p class="text-small text-cloud">
            Whoever has this link can join, and then add, move and remove tracks. A new link ends
            this one. People who joined stay.
          </p>
          <Copy value={invitation} label="invitation link" />
        {:else}
          <p class="text-small text-cloud">
            Send friends a link, and they can add, move and remove tracks too.
          </p>
        {/if}
        <div class="flex flex-wrap gap-2">
          <form method="POST" action="?/invite" {@attach enhance()}>
            <Button type="submit" small>
              <LinkIcon size={16} aria-hidden="true" />{invitation ? "New link" : "Create a link"}
            </Button>
          </form>
          {#if invitation}
            <form method="POST" action="?/close" {@attach enhance()}>
              <Button type="submit" small variant="danger">
                <LinkOff size={16} aria-hidden="true" />Turn off
              </Button>
            </form>
          {/if}
        </div>
      </div>
    </section>
  {/if}
</div>

{#if owner}
  <dialog
    bind:this={editor}
    aria-label="Edit playlist"
    class="w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 shadow-raised"
  >
    <h2 class="mb-4">Edit playlist</h2>
    <PlaylistForm
      action="?/update"
      save="Save"
      {playlist}
      message={editing ? message : null}
      oncancel={() => editor?.close()}
      ondone={() => editor?.close()}
    />
  </dialog>
  <form bind:this={deletion} method="POST" action="?/delete" hidden {@attach enhance()}></form>
  <Confirm
    bind:this={removal}
    title="Delete this playlist?"
    confirm="Delete"
    onconfirm={() => deletion?.requestSubmit()}
  >
    {playlist.title} is gone for everyone who keeps it with you.
  </Confirm>
{/if}
<Confirm
  bind:this={farewell}
  title={leaving === data.username ? "Leave this playlist?" : `Remove ${leaving}?`}
  confirm={leaving === data.username ? "Leave" : "Remove"}
  onconfirm={leave}
>
  What {leaving === data.username ? "you" : leaving} added stays in it.
</Confirm>
