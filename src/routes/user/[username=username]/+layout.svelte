<script lang="ts">
  import Play from "@tabler/icons-svelte-runes/icons/player-play";
  import Clock from "@tabler/icons-svelte-runes/icons/clock";
  import Gift from "@tabler/icons-svelte-runes/icons/gift";
  import Playlists from "@tabler/icons-svelte-runes/icons/playlist";
  import Heart from "@tabler/icons-svelte-runes/icons/heart";
  import Report from "@tabler/icons-svelte-runes/icons/report-analytics";
  import Trophy from "@tabler/icons-svelte-runes/icons/trophy";
  import Books from "@tabler/icons-svelte-runes/icons/books";
  import Dashboard from "@tabler/icons-svelte-runes/icons/layout-dashboard";
  import { page } from "$app/state";
  import Avatar from "#lib/components/Avatar.svelte";
  import FollowButton from "#lib/components/FollowButton.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import NowPlaying from "#lib/components/NowPlaying.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Tabs from "#lib/components/Tabs.svelte";
  import { count, date, listeningTime } from "#lib/format.ts";
  import { nameOf, ownImage } from "#lib/people.ts";

  let { data, children } = $props();

  const profile = $derived(data.profile);
  const time = $derived(
    listeningTime(profile.listening_ms, profile.unknown_duration_plays, profile.plays),
  );
  const base = $derived(`/user/${profile.username}`);
  const tabs = $derived(
    [
      { path: "", name: "Overview", icon: Dashboard },
      { path: "/library", name: "Library", icon: Books },
      { path: "/top/artists", name: "Top", icon: Trophy },
      { path: "/report", name: "Report", icon: Report },
      { path: "/loved", name: "Loved", icon: Heart },
      { path: "/playlists", name: "Playlists", icon: Playlists },
      { path: "/wrapped", name: "Wrapped", icon: Gift },
    ].map(({ path, name, icon }) => ({
      href: base + path,
      name,
      icon,
      current: path.startsWith("/top")
        ? page.url.pathname.startsWith(`${base}/top/`)
        : page.url.pathname === base + path,
    })),
  );
</script>

<div class="flex flex-col gap-8">
  <header class="relative flex flex-col gap-5">
    {#if profile.banner}
      <Backdrop image={profile.banner} />
      <img
        src={ownImage(profile.banner)}
        alt=""
        class="h-28 w-full rounded-xl object-cover sm:aspect-5/1 sm:h-auto"
      />
    {:else if data.topArtist !== null}
      <Backdrop kind="artists" id={data.topArtist} />
    {/if}
    <div class="flex flex-wrap items-end justify-between gap-5">
      <div class="flex min-w-0 flex-wrap items-end gap-x-5 gap-y-3">
        {#if profile.avatar || profile.banner}
          <Avatar
            person={profile}
            size={112}
            class={profile.banner ? "-mt-20 self-start ring-4 ring-void" : ""}
          />
        {/if}
        <div class="min-w-0">
          <h1>{nameOf(profile)}</h1>
          <p class="text-small text-smoke">
            {#if profile.display_name}@{profile.username} ·{/if}
            Member since {date(profile.created_at, data.timeZone)}
          </p>
          <p class="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-cloud">
            <a class="quiet-link" href="{base}/followers">
              <span class="font-medium text-white tabular-nums">{count(profile.followers)}</span>
              {profile.followers === 1 ? "follower" : "followers"}
            </a>
            <a class="quiet-link" href="{base}/following">
              <span class="font-medium text-white tabular-nums">{count(profile.following)}</span>
              following
            </a>
            {#if profile.you?.followed_by}
              <span class="chip">{profile.you.follows ? "Friends" : "Follows you"}</span>
            {/if}
          </p>
          {#if data.sharedTaste !== null}
            <p class="text-small text-accent">
              {Math.round(data.sharedTaste)}% shared taste with you
            </p>
          {/if}
          <p class="text-small">
            <a class="link" href="{base}/compare">
              {data.username && !data.own ? "Compare with you" : "Compare with someone"}
            </a>
            {#if data.own}
              · <a class="link" href="/settings/profile">Edit profile</a>
            {/if}
          </p>
          {#if data.username && !data.own}
            <div class="mt-3">
              <FollowButton
                username={profile.username}
                name={nameOf(profile)}
                follows={profile.you?.follows ?? false}
              />
            </div>
          {/if}
        </div>
      </div>
      <dl class="flex flex-wrap gap-x-10 gap-y-3">
        <Stat label="Plays" icon={Play} value={profile.plays} />
        <Stat label="Listening time" icon={Clock} {...time} />
      </dl>
    </div>
    {#key profile.username}
      <NowPlaying username={profile.username} initial={profile.now_playing} />
    {/key}
    <Tabs label="Profile" {tabs} />
  </header>
  {@render children()}
</div>
