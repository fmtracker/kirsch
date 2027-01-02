<script lang="ts">
  import Play from "phosphor-svelte/lib/PlayIcon";
  import Title from "#lib/components/Title.svelte";
  import Clock from "phosphor-svelte/lib/ClockIcon";
  import Users from "phosphor-svelte/lib/UsersIcon";
  import Art from "#lib/components/Art.svelte";
  import AddToPlaylist from "#lib/components/AddToPlaylist.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import DeleteMine from "#lib/components/DeleteMine.svelte";
  import Genres from "#lib/components/Genres.svelte";
  import Head from "#lib/components/Head.svelte";
  import Listeners from "#lib/components/Listeners.svelte";
  import LoveButton from "#lib/components/LoveButton.svelte";
  import OwnCover from "#lib/components/OwnCover.svelte";
  import PlaysByMonth from "#lib/components/PlaysByMonth.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import YourPlays from "#lib/components/YourPlays.svelte";
  import { duration, plural } from "#lib/format.ts";

  let { data } = $props();

  const track = $derived(data.track);
  const art = $derived(
    data.album
      ? { kind: "albums" as const, id: data.album.id }
      : { kind: "tracks" as const, id: track.id },
  );
</script>

<Head
  title="{track.title} by {track.artist.name}"
  description="{track.title} by {track.artist.name}: {plural(track.plays, 'play')} by {plural(
    track.listeners,
    'listener',
  )}."
  image="/art/{art.kind}/{art.id}?size=large"
/>

<div class="sections">
  <header class="relative flex flex-col items-start gap-6 md:flex-row md:items-center">
    <Backdrop {...data.cover ? { image: data.cover } : art} />
    <Art kind={art.kind} id={art.id} cover={data.cover} size={240} alt="" eager />
    <div class="flex min-w-0 flex-col gap-4">
      <div>
        <h1>{track.title}</h1>
        <p class="text-sub text-silver">
          <a class="quiet-link" href="/artist/{track.artist.id}">{track.artist.name}</a>
          {#if data.album}
            <span class="text-smoke">{" · "}</span><a
              class="quiet-link"
              href="/album/{data.album.id}"
            >
              {data.album.title}
            </a>
          {/if}
          {#if track.release_year}<span class="text-smoke">{" · "}{track.release_year}</span>{/if}
        </p>
      </div>
      <dl class="flex flex-wrap gap-x-10 gap-y-3">
        <Stat label="Plays" icon={Play} value={track.plays} />
        <Stat label="Listeners" icon={Users} value={track.listeners} />
        {#if track.duration_ms !== null}
          <Stat label="Length" icon={Clock} value={duration(track.duration_ms)} />
        {/if}
      </dl>
      <Genres genres={track.genres} />
      <YourPlays you={track.you} timeZone={data.timeZone} />
      {#if track.you}
        <div class="flex flex-wrap gap-2">
          <LoveButton
            kind="tracks"
            id={track.id}
            loved={track.you.loved}
            name={track.title}
            label
          />
          <AddToPlaylist {track} />
          {#if track.you.plays > 0}
            <DeleteMine kind="track" id={track.id} plays={track.you.plays} name={track.title} />
          {/if}
        </div>
      {/if}
    </div>
  </header>

  <PlaysByMonth of={data.activity} />

  <div class="grid gap-5 lg:grid-cols-2">
    <section class="flex min-w-0 flex-col gap-3">
      <Title icon={Users}>Top listeners</Title>
      <div class="card">
        <Listeners items={data.listeners} />
        {#if data.listeners.length === 0}
          <p class="text-small text-cloud">No public listeners yet.</p>
        {/if}
      </div>
    </section>
    {#if data.signedIn}
      <OwnCover track={track.id} has={data.cover !== null} />
    {/if}
  </div>
</div>
