<script lang="ts">
  import Headphones from "phosphor-svelte/lib/HeadphonesIcon";
  import Microphone from "phosphor-svelte/lib/MicrophoneStageIcon";
  import Music from "phosphor-svelte/lib/MusicNotesIcon";
  import UserHeart from "phosphor-svelte/lib/UsersThreeIcon";
  import { page } from "$app/state";
  import Art from "#lib/components/Art.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import Block from "#lib/components/Block.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Genres from "#lib/components/Genres.svelte";
  import Head from "#lib/components/Head.svelte";
  import LoveButton from "#lib/components/LoveButton.svelte";
  import People from "#lib/components/People.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Recommended from "#lib/components/Recommended.svelte";
  import Title from "#lib/components/Title.svelte";
  import { countryName } from "#lib/countries.ts";
  import { plural } from "#lib/format.ts";
  import { withQuery } from "#lib/page.ts";
  import { nameOf } from "#lib/people.ts";

  let { data } = $props();

  const first = $derived(data.first?.value);
  /** The genres that led to the most of what is here. */
  const genres = $derived.by(() => {
    const found = new Map<string, number>();
    for (const { because_genres } of [...data.artists, ...data.tracks])
      for (const genre of because_genres) found.set(genre, (found.get(genre) ?? 0) + 1);
    return [...found]
      .filter(([, times]) => times > 1)
      .toSorted((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  });
  const genre = $derived(genres.find((name) => name === page.url.searchParams.get("genre")));
  const fits = (entry: { because_genres: string[] }) =>
    genre === undefined || entry.because_genres.includes(genre);
</script>

<Head title="Discover" description="Music and people close to what you play." />

<div class="sections">
  <div class="relative flex flex-col gap-8">
    {#if first}<Backdrop kind="artists" id={first.artist.id} />{/if}
    <header class="flex flex-col gap-1">
      <h1>Discover</h1>
      <p class="text-cloud">Music you have never played, picked from what you do.</p>
    </header>

    {#if data.status === "not_enough_data"}
      <Empty>Recommendations start at about 20 plays. They are refreshed every so often.</Empty>
    {:else if !data.first && data.tracks.length === 0}
      <Empty>Nothing new to suggest yet.</Empty>
    {/if}

    {#if first}
      {const { artist, tracks, because } = $derived(first)}
      <section class="grid items-center gap-8 lg:grid-cols-[3fr_2fr]" aria-labelledby="first">
        <div class="flex min-w-0 flex-col gap-6 sm:flex-row sm:items-center">
          <a href="/artist/{artist.id}" tabindex="-1" aria-hidden="true" class="shrink-0">
            <Art kind="artists" id={artist.id} size={220} eager />
          </a>
          <div class="flex min-w-0 flex-col gap-3">
            <p class="text-small text-accent">Your closest match</p>
            <h2 id="first" class="text-title">
              <a class="quiet-link" href="/artist/{artist.id}">{artist.name}</a>
            </h2>
            <p class="text-small text-cloud">
              {[
                artist.country && countryName(artist.country),
                artist.listeners > 0 && plural(artist.listeners, "listener"),
                artist.plays > 0 && plural(artist.plays, "play"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {#if because.length > 0}
              <p class="text-small text-silver">Because you play {because.join(", ")}</p>
            {/if}
            <Genres genres={artist.genres.slice(0, 4)} />
            <div>
              <LoveButton
                kind="artists"
                id={artist.id}
                loved={artist.you?.loved ?? false}
                name={artist.name}
                label
              />
            </div>
          </div>
        </div>
        {#if tracks.length > 0}
          <div class="card flex min-w-0 flex-col gap-3">
            <h3>Where to start</h3>
            <RankList
              items={tracks.map((track) => ({
                key: track.id,
                name: track.name,
                href: `/track/${track.id}`,
                sub: track.album?.title,
                subHref: track.album ? `/album/${track.album.id}` : undefined,
                count: track.plays,
                art: { kind: "tracks", id: track.id },
              }))}
            />
          </div>
        {/if}
      </section>
    {/if}
  </div>

  {#if data.artists.length > 0 || data.tracks.length > 0}
    <div class="flex flex-col gap-8">
      {#if genres.length > 1}
        <Filter
          label="Genre"
          options={[
            { href: withQuery(page.url, { genre: null }), name: "Everything", current: !genre },
            ...genres.map((name) => ({
              href: withQuery(page.url, { genre: name }),
              name,
              current: name === genre,
            })),
          ]}
        />
      {/if}
      <section class="flex flex-col gap-4" hidden={!data.artists.some(fits)}>
        <Title icon={Microphone}>Artists to meet</Title>
        <div class="@container">
          <ul class="grid grid-cols-2 gap-x-5 gap-y-8 @xl:grid-cols-4 @4xl:grid-cols-6">
            <!-- Hidden, not gone, so that each remembers its love. -->
            {#each data.artists as entry (entry.item.id)}
              <li class="min-w-0" hidden={!fits(entry)}>
                <a href="/artist/{entry.item.id}" tabindex="-1" aria-hidden="true">
                  <Art kind="artists" id={entry.item.id} size={180} fluid />
                </a>
                <div class="mt-2 flex items-start gap-1">
                  <div class="min-w-0 flex-1">
                    <a
                      class="quiet-link block truncate font-medium text-white"
                      href="/artist/{entry.item.id}"
                    >
                      {entry.item.name}
                    </a>
                    <p class="truncate text-small text-cloud">
                      {entry.because_genres.slice(0, 2).join(", ")}
                    </p>
                    {#if entry.listeners > 0}
                      <p class="text-caption text-smoke tabular-nums">
                        {plural(entry.listeners, "listener")} this month
                      </p>
                    {/if}
                  </div>
                  <LoveButton
                    kind="artists"
                    id={entry.item.id}
                    loved={false}
                    name={entry.item.name}
                  />
                </div>
              </li>
            {/each}
          </ul>
        </div>
      </section>
      <section class="mt-4 flex flex-col gap-4" hidden={!data.tracks.some(fits)}>
        <Title icon={Music}>Tracks to try</Title>
        <Recommended kind="tracks" items={data.tracks} {genre} />
      </section>
    </div>
  {/if}

  {#if data.favourites}
    <Block of={data.favourites}>
      {#snippet children(favourites)}
        {#if favourites.length > 0}
          <section class="flex flex-col gap-4">
            <Title icon={Headphones}>On repeat for people like you</Title>
            <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {#each favourites as track (track.id)}
                <li class="card flex min-w-0 items-center gap-4">
                  <Art kind="tracks" id={track.id} size={72} />
                  <div class="min-w-0 flex-1">
                    <a class="quiet-link block truncate text-white" href="/track/{track.id}">
                      {track.title}
                    </a>
                    <a
                      class="quiet-link block truncate text-small text-cloud"
                      href="/artist/{track.artist.id}"
                    >
                      {track.artist.name}
                    </a>
                    <p class="truncate text-caption text-smoke tabular-nums">
                      {plural(track.plays, "play")} by
                      <a class="quiet-link" href="/user/{track.person.username}">
                        {nameOf(track.person)}
                      </a>
                    </p>
                  </div>
                  <LoveButton kind="tracks" id={track.id} loved={false} name={track.title} />
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      {/snippet}
    </Block>
  {/if}

  <section class="flex flex-col gap-4">
    <Title icon={UserHeart}>People with shared taste</Title>
    {#if data.people === null}
      <p class="text-cloud">
        People are off while your profile is private.
        <a class="link" href="/settings/account">Change it</a>
      </p>
    {:else if data.people.length === 0}
      <p class="text-cloud">Nobody yet. This needs public profiles with music in common.</p>
    {:else}
      <People people={data.people.slice(0, 8)} />
    {/if}
  </section>
</div>
