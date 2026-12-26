<script lang="ts">
  import { page } from "$app/state";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import NowPlaying from "#lib/components/NowPlaying.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Tabs from "#lib/components/Tabs.svelte";
  import { count, date, listeningTime } from "#lib/format.ts";

  let { data, children } = $props();

  const profile = $derived(data.profile);
  const time = $derived(
    listeningTime(profile.listening_ms, profile.unknown_duration_plays, profile.plays),
  );
  const base = $derived(`/user/${profile.username}`);
  const tabs = $derived(
    [
      { path: "", name: "Overview" },
      { path: "/library", name: "Library" },
      { path: "/top/artists", name: "Top" },
      { path: "/report", name: "Report" },
      { path: "/loved", name: "Loved" },
      { path: "/wrapped", name: "Wrapped" },
    ].map(({ path, name }) => ({
      href: base + path,
      name,
      current: path.startsWith("/top")
        ? page.url.pathname.startsWith(`${base}/top/`)
        : page.url.pathname === base + path,
    })),
  );
</script>

<div class="flex flex-col gap-8">
  <header class="relative flex flex-col gap-5">
    {#if data.topArtist !== null}
      <Backdrop kind="artists" id={data.topArtist} />
    {/if}
    <div class="flex flex-wrap items-end justify-between gap-5">
      <div>
        <h1>{profile.username}</h1>
        <p class="text-small text-smoke">Member since {date(profile.created_at, data.timeZone)}</p>
        {#if data.sharedTaste !== null}
          <p class="text-small text-accent">
            {Math.round(data.sharedTaste)}% shared taste with you
          </p>
        {/if}
        <p class="text-small">
          <a class="link" href="{base}/compare">
            {data.username && !data.own ? "Compare with you" : "Compare with someone"}
          </a>
        </p>
      </div>
      <dl class="flex flex-wrap gap-x-10 gap-y-3">
        <Stat label="Plays" value={count(profile.plays)} />
        <Stat label="Listening time" value={time.value} note={time.note} />
      </dl>
    </div>
    {#key profile.username}
      <NowPlaying username={profile.username} initial={profile.now_playing} />
    {/key}
    <Tabs label="Profile" {tabs} />
  </header>
  {@render children()}
</div>
