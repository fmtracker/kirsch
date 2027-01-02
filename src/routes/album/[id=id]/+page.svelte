<script lang="ts">
  import Play from "phosphor-svelte/lib/PlayIcon";
  import Title from "#lib/components/Title.svelte";
  import Music from "phosphor-svelte/lib/MusicNotesIcon";
  import Users from "phosphor-svelte/lib/UsersIcon";
  import Art from "#lib/components/Art.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import DeleteMine from "#lib/components/DeleteMine.svelte";
  import Genres from "#lib/components/Genres.svelte";
  import Head from "#lib/components/Head.svelte";
  import Listeners from "#lib/components/Listeners.svelte";
  import LoveButton from "#lib/components/LoveButton.svelte";
  import PlaysByMonth from "#lib/components/PlaysByMonth.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import YourPlays from "#lib/components/YourPlays.svelte";
  import { duration, plural } from "#lib/format.ts";

  let { data } = $props();

  const album = $derived(data.album);
</script>

<Head
  title="{album.title} by {album.artist.name}"
  description="{album.title} by {album.artist.name}: {plural(album.plays, 'play')} by {plural(
    album.listeners,
    'listener',
  )}."
  image="/art/albums/{album.id}?size=large"
/>

<div class="sections">
  <header class="relative flex flex-col items-start gap-6 md:flex-row md:items-center">
    <Backdrop kind="albums" id={album.id} />
    <Art kind="albums" id={album.id} size={240} alt="Cover of {album.title}" eager />
    <div class="flex min-w-0 flex-col gap-4">
      <div>
        <h1>{album.title}</h1>
        <p class="text-sub text-silver">
          <a class="quiet-link" href="/artist/{album.artist.id}">{album.artist.name}</a>
          {#if album.release_year}<span class="text-smoke">{" · "}{album.release_year}</span>{/if}
        </p>
      </div>
      <dl class="flex flex-wrap gap-x-10 gap-y-3">
        <Stat label="Plays" icon={Play} value={album.plays} />
        <Stat label="Listeners" icon={Users} value={album.listeners} />
      </dl>
      <Genres genres={album.genres} />
      <YourPlays you={album.you} timeZone={data.timeZone} />
      {#if album.you}
        <div class="flex flex-wrap gap-2">
          <LoveButton
            kind="albums"
            id={album.id}
            loved={album.you.loved}
            name={album.title}
            label
          />
          {#if album.you.plays > 0}
            <DeleteMine kind="album" id={album.id} plays={album.you.plays} name={album.title} />
          {/if}
        </div>
      {/if}
    </div>
  </header>

  <div class="grid gap-5 lg:grid-cols-[2fr_1fr]">
    <section class="flex min-w-0 flex-col gap-3">
      <Title icon={Music}>Tracks, most played first</Title>
      <ol class="card">
        {#each data.tracks as track, index (track.id)}
          <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
            <span class="w-7 text-right text-small text-smoke tabular-nums">{index + 1}</span>
            <Art kind="albums" id={album.id} size={48} />
            <span class="min-w-0 flex-1 truncate">
              <a class="quiet-link text-white" href="/track/{track.id}">{track.title}</a>
              {#if track.artist.id !== album.artist.id}
                <a class="quiet-link text-small text-cloud" href="/artist/{track.artist.id}">
                  {track.artist.name}
                </a>
              {/if}
            </span>
            <span class="hidden text-small text-smoke tabular-nums sm:inline">
              {track.duration_ms === null ? "" : duration(track.duration_ms)}
            </span>
            <span class="w-20 text-right text-small text-cloud tabular-nums">
              {plural(track.plays, "play")}
            </span>
          </li>
        {/each}
      </ol>
    </section>
    <div class="flex min-w-0 flex-col gap-8">
      <section class="flex flex-col gap-3">
        <Title icon={Users}>Top listeners</Title>
        <div class="card">
          <Listeners items={data.listeners} />
          {#if data.listeners.length === 0}
            <p class="text-small text-cloud">No public listeners yet.</p>
          {/if}
        </div>
      </section>
      <PlaysByMonth of={data.activity} />
    </div>
  </div>
</div>
