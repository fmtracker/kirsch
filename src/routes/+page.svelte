<script lang="ts">
  import Code from "@tabler/icons-svelte-runes/icons/code";
  import ShieldLock from "@tabler/icons-svelte-runes/icons/shield-lock";
  import UserHeart from "@tabler/icons-svelte-runes/icons/user-heart";
  import Title from "#lib/components/Title.svelte";
  import Compass from "@tabler/icons-svelte-runes/icons/compass";
  import { PUBLIC_API_URL } from "$app/env/public";
  import ArrowRight from "@tabler/icons-svelte-runes/icons/arrow-right";
  import Bars from "#lib/components/Bars.svelte";
  import Button from "#lib/components/Button.svelte";
  import Head from "#lib/components/Head.svelte";
  import Heatmap from "#lib/components/Heatmap.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import { plural } from "#lib/format.ts";

  let { data } = $props();

  const hours = [
    3, 2, 1, 0, 0, 1, 4, 11, 16, 12, 9, 10, 13, 12, 10, 12, 15, 19, 24, 28, 33, 39, 26, 12,
  ];
  const week = [31, 24, 45, 38, 52, 71, 64, 29, 35, 41, 33, 58, 83, 61];
  const year = Array.from({ length: 371 }, (_, i) => ({
    bucket: new Date(Date.UTC(2025, 0, 6 + i)).toISOString().slice(0, 10),
    plays: (i * 2_654_435) % 97 > 30 ? ((i * 31) % 47) + Math.floor(i / 12) : 0,
  }));
  const ranked = ["Portishead", "Boards of Canada", "Stereolab", "Slowdive"].map((name, i) => ({
    key: name,
    name,
    count: 214 - i * 47,
  }));

  const players = [
    { name: "Pano Scrobbler", how: "Add a GNU FM account", address: `${PUBLIC_API_URL}/2.0/` },
    {
      name: "multi-scrobbler",
      how: "A Libre.fm client or source",
      address: `${PUBLIC_API_URL}/2.0/`,
    },
    {
      name: "ListenBrainz apps",
      how: "A custom server and a token from your settings",
      address: PUBLIC_API_URL,
    },
    {
      name: "Last.fm compatible apps",
      how: "Any that lets you change the server",
      address: `${PUBLIC_API_URL}/2.0/`,
    },
  ];
</script>

<Head
  title="Keep what you play"
  description="fmtracker keeps every play you make and shows you what you listen to."
/>

<div class="sections py-6">
  <section class="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
    <div class="flex flex-col items-start gap-6">
      <h1 class="text-head font-light md:text-display">
        Every play you make, kept and <span class="text-accent">counted</span>
      </h1>
      <p class="max-w-md text-sub text-silver">
        Connect your music player and see what you really listen to, by week, by year and by hour of
        the day.
      </p>
      <div class="flex flex-wrap items-center gap-6">
        <Button href="/register" variant="primary">
          Create an account <ArrowRight size={16} aria-hidden="true" />
        </Button>
        <a class="link text-small font-medium" href="/charts">See the charts</a>
      </div>
    </div>
    <div class="mx-auto w-full max-w-md">
      <ListeningClock {hours} label="Example day, plays by hour" />
      <p class="text-center text-caption text-smoke">Example day</p>
    </div>
  </section>

  {#if data.artists.length >= 5}
    <section class="flex flex-col gap-5">
      <h2 class="text-title">This week on fmtracker</h2>
      <div class="card">
        <RankList
          unit="listener"
          items={data.artists.map((artist) => ({
            key: artist.id,
            name: artist.name,
            href: `/artist/${artist.id}`,
            sub: plural(artist.plays, "play"),
            count: artist.listeners,
            art: { kind: "artists", id: artist.id },
          }))}
        />
      </div>
    </section>
  {/if}

  <section class="flex flex-col gap-5">
    <h2 class="text-title">Works with your player</h2>
    <ul class="grid gap-5 md:grid-cols-2">
      {#each players as player (player.name)}
        <li class="card">
          <h3 class="text-sub">{player.name}</h3>
          <p class="text-silver">{player.how}</p>
          <code class="mt-2 block font-mono text-small text-cloud">{player.address}</code>
        </li>
      {/each}
    </ul>
  </section>

  <section class="flex max-w-2xl flex-col gap-3">
    <h2 class="text-title">Bring your history</h2>
    <p>
      Import a file from a Last.fm export tool, from ListenBrainz, or Spotify's extended streaming
      history. Sending a file again adds nothing.
    </p>
  </section>

  <section class="flex flex-col gap-5">
    <h2 class="text-title">What you get to see</h2>
    <div class="grid gap-5 lg:grid-cols-2">
      <div class="card">
        <p class="mb-2 text-caption text-smoke">Example: two weeks</p>
        <Bars
          name="Example plays by day"
          points={week.map((value, i) => ({ label: `Day ${i + 1}`, value }))}
        />
      </div>
      <div class="card">
        <p class="mb-2 text-caption text-smoke">Example: top artists</p>
        <RankList items={ranked} />
      </div>
      <div class="card min-w-0 lg:col-span-2">
        <p class="mb-2 text-caption text-smoke">Example: a year</p>
        <Heatmap days={year} />
      </div>
    </div>
  </section>

  <section class="grid gap-5 md:grid-cols-2">
    <div class="flex flex-col gap-2">
      <Title icon={Compass}>Find music</Title>
      <p>
        Recommendations come from the genres of what you play. They skip what you have already
        heard.
      </p>
    </div>
    <div class="flex flex-col gap-2">
      <Title icon={UserHeart}>Find people</Title>
      <p>
        See who shares your taste and which artists you have in common. Private profiles are never
        suggested.
      </p>
    </div>
    <div class="flex flex-col gap-2">
      <Title icon={ShieldLock}>Your data stays yours</Title>
      <p>Export everything as one file, make your profile private, or delete the whole account.</p>
    </div>
    <div class="flex flex-col gap-2">
      <Title icon={Code}>Build on it</Title>
      <p>
        The API is open and apps need no secret keys.
        <a class="link" href="{PUBLIC_API_URL}/openapi.yaml">Read the API description</a>.
      </p>
    </div>
  </section>

  <section class="flex flex-col items-center gap-5 py-20 text-center">
    <h2 class="text-head font-light">Start counting today</h2>
    <Button href="/register" variant="primary">Create an account</Button>
  </section>
</div>
