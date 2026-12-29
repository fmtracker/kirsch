<script lang="ts">
  import Play from "@tabler/icons-svelte-runes/icons/player-play";
  import Disc from "@tabler/icons-svelte-runes/icons/disc";
  import Title from "#lib/components/Title.svelte";
  import MapPin from "@tabler/icons-svelte-runes/icons/map-pin";
  import Music from "@tabler/icons-svelte-runes/icons/music";
  import Users from "@tabler/icons-svelte-runes/icons/users";
  import Headphones from "@tabler/icons-svelte-runes/icons/headphones";
  import Art from "#lib/components/Art.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import ArtGrid from "#lib/components/ArtGrid.svelte";
  import DeleteMine from "#lib/components/DeleteMine.svelte";
  import Genres from "#lib/components/Genres.svelte";
  import Head from "#lib/components/Head.svelte";
  import Listeners from "#lib/components/Listeners.svelte";
  import LoveButton from "#lib/components/LoveButton.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import YourPlays from "#lib/components/YourPlays.svelte";
  import { countryName } from "#lib/countries.ts";
  import { plural } from "#lib/format.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const artist = $derived(data.artist);
</script>

<Head
  title={artist.name}
  description="{artist.name} on {data.site.name}: {plural(artist.plays, 'play')} by {plural(
    artist.listeners,
    'listener',
  )}."
  image="/art/artists/{artist.id}?size=large"
/>

<div class="sections">
  <header class="relative flex flex-col items-start gap-6 md:flex-row md:items-center">
    <Backdrop kind="artists" id={artist.id} />
    <Art kind="artists" id={artist.id} size={220} alt={artist.name} eager />
    <div class="flex min-w-0 flex-col gap-4">
      <h1>{artist.name}</h1>
      <dl class="flex flex-wrap gap-x-10 gap-y-3">
        <Stat label="Plays" icon={Play} value={artist.plays} />
        <Stat label="Listeners" icon={Users} value={artist.listeners} />
        {#if artist.country}
          <Stat label="From" icon={MapPin} value={countryName(artist.country)} />
        {/if}
      </dl>
      <Genres genres={artist.genres} />
      <YourPlays you={artist.you} timeZone={data.timeZone} />
      {#if artist.you}
        <div class="flex flex-wrap gap-2">
          <LoveButton
            kind="artists"
            id={artist.id}
            loved={artist.you.loved}
            name={artist.name}
            label
          />
          {#if artist.you.plays > 0}
            <DeleteMine kind="artist" id={artist.id} plays={artist.you.plays} name={artist.name} />
          {/if}
        </div>
      {/if}
    </div>
  </header>

  {#if data.yours}
    <section class="flex flex-col gap-3">
      <Title icon={Headphones}>Your tracks</Title>
      <div class="card">
        <RankList
          items={ranked(
            "tracks",
            data.yours.tracks.map((t) => ({ ...t, artist: undefined })),
          )}
        />
      </div>
      {#if data.yours.tracks.length === 10}
        <a
          class="link self-start text-small"
          href="/user/{data.yours.username}/top/tracks?artist={artist.id}"
        >
          All your tracks by {artist.name}
        </a>
      {/if}
    </section>
  {/if}

  <div class="grid gap-5 lg:grid-cols-[2fr_1fr]">
    <section class="flex min-w-0 flex-col gap-3">
      <Title icon={Music}>Top tracks</Title>
      <div class="card">
        <RankList
          items={data.tracks.map((t) => ({
            key: t.id,
            name: t.name,
            href: `/track/${t.id}`,
            count: t.plays,
            art: { kind: "tracks", id: t.id },
          }))}
        />
      </div>
    </section>
    <section class="flex min-w-0 flex-col gap-3">
      <Title icon={Users}>Top listeners</Title>
      <div class="card">
        <Listeners items={data.listeners} />
        {#if data.listeners.length === 0}
          <p class="text-small text-cloud">No public listeners yet.</p>
        {/if}
      </div>
    </section>
  </div>

  {#if data.albums.length > 0}
    <section class="flex flex-col gap-3">
      <Title icon={Disc}>Top albums</Title>
      <ArtGrid
        items={data.albums.map((a) => ({
          key: a.id,
          name: a.name,
          href: `/album/${a.id}`,
          count: a.plays,
          art: { kind: "albums", id: a.id },
        }))}
      />
    </section>
  {/if}

  {#if data.more && data.more.artists.length > 0}
    <section class="flex flex-col gap-3">
      <h2>
        More in <a class="link" href="/genres/{data.more.genre.id}">{data.more.genre.name}</a>
      </h2>
      <ul class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
        {#each data.more.artists as other (other.id)}
          <li class="min-w-0 text-center">
            <a href="/artist/{other.id}" class="quiet-link block">
              <Art kind="artists" id={other.id} size={180} fluid />
              <span class="mt-2 block truncate text-small font-medium text-white">
                {other.name}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</div>
