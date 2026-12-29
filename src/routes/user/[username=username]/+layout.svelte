<script lang="ts">
  import Dashboard from "@tabler/icons-svelte-runes/icons/layout-dashboard";
  import DashboardFilled from "@tabler/icons-svelte-runes/icons/layout-dashboard-filled";
  import Book from "@tabler/icons-svelte-runes/icons/book";
  import BookFilled from "@tabler/icons-svelte-runes/icons/book-filled";
  import Trophy from "@tabler/icons-svelte-runes/icons/trophy";
  import TrophyFilled from "@tabler/icons-svelte-runes/icons/trophy-filled";
  import Report from "@tabler/icons-svelte-runes/icons/report-analytics";
  import ReportFilled from "@tabler/icons-svelte-runes/icons/report-analytics-filled";
  import Heart from "@tabler/icons-svelte-runes/icons/heart";
  import HeartFilled from "@tabler/icons-svelte-runes/icons/heart-filled";
  import Playlists from "@tabler/icons-svelte-runes/icons/playlist";
  import PlaylistsFilled from "@tabler/icons-svelte-runes/icons/playlist-filled";
  import Gift from "@tabler/icons-svelte-runes/icons/gift";
  import GiftFilled from "@tabler/icons-svelte-runes/icons/gift-filled";
  import Play from "@tabler/icons-svelte-runes/icons/player-play";
  import Clock from "@tabler/icons-svelte-runes/icons/clock";
  import { page } from "$app/state";
  import Avatar from "#lib/components/Avatar.svelte";
  import Flag from "#lib/components/Flag.svelte";
  import FollowButton from "#lib/components/FollowButton.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import NowPlaying from "#lib/components/NowPlaying.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Tabs from "#lib/components/Tabs.svelte";
  import { accentStyle } from "#lib/accent.ts";
  import { count, date, listeningTime } from "#lib/format.ts";
  import { nameOf, ownImage } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";
  import { serviceOf } from "#lib/services.ts";

  let { data, children } = $props();

  const profile = $derived(data.profile);
  const time = $derived(
    listeningTime(profile.listening_ms, profile.unknown_duration_plays, profile.plays),
  );
  const base = $derived(`/user/${profile.username}`);
  const tabs = $derived(
    [
      { path: "", name: "Overview", icon: { outline: Dashboard, filled: DashboardFilled } },
      { path: "/library", name: "Library", icon: { outline: Book, filled: BookFilled } },
      { path: "/top/artists", name: "Top", icon: { outline: Trophy, filled: TrophyFilled } },
      { path: "/report", name: "Report", icon: { outline: Report, filled: ReportFilled } },
      { path: "/loved", name: "Loved", icon: { outline: Heart, filled: HeartFilled } },
      {
        path: "/playlists",
        name: "Playlists",
        icon: { outline: Playlists, filled: PlaylistsFilled },
      },
      { path: "/wrapped", name: "Wrapped", icon: { outline: Gift, filled: GiftFilled } },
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

<div class="flex flex-col gap-8" style={accentStyle(profile.accent_color)}>
  <header class="relative flex flex-col gap-5">
    {#if profile.banner}
      <Backdrop image={profile.banner} />
      <img
        {@attach still()}
        src={ownImage(profile.banner)}
        alt=""
        class="h-28 w-full rounded-xl object-cover sm:aspect-5/1 sm:h-auto"
      />
    {:else if data.topArtist !== null}
      <Backdrop kind="artists" id={data.topArtist} />
    {/if}
    <div class="flex flex-wrap items-end justify-between gap-5">
      <div class="flex min-w-0 flex-col gap-3">
        {#if profile.avatar || profile.banner}
          <Avatar
            person={profile}
            size={112}
            class={profile.banner ? "-mt-20 self-start ring-4 ring-void" : ""}
          />
        {/if}
        <div class="min-w-0">
          <h1>
            {nameOf(profile)}
            {#if profile.country}<Flag country={profile.country} />{/if}
          </h1>
          <p class="text-small text-smoke">
            {#if profile.display_name}@{profile.username} ·{/if}
            Member since {date(profile.created_at, data.timeZone)}
          </p>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-cloud">
            <a class="quiet-link" href="{base}/followers">
              <span class="font-medium text-white tabular-nums">{count(profile.followers)}</span>
              {profile.followers === 1 ? "follower" : "followers"}
            </a>
            <a class="quiet-link" href="{base}/following">
              <span class="font-medium text-white tabular-nums">{count(profile.following)}</span>
              following
            </a>
            {#if data.username && !data.own}
              <FollowButton
                username={profile.username}
                name={nameOf(profile)}
                follows={profile.you?.follows ?? false}
                followedBy={profile.you?.followed_by ?? false}
              />
            {/if}
          </div>
          {#if profile.connections.length > 0}
            <ul
              class="flex flex-wrap gap-x-4 gap-y-1 text-small text-cloud"
              aria-label="Connections"
            >
              {#each profile.connections as { service, name, url } (service)}
                {const { name: at, icon: Mark } = $derived(serviceOf(service))}
                <li class="flex min-w-0 items-center gap-1.5">
                  <Mark size={16} aria-hidden="true" class="shrink-0" />
                  <span class="sr-only">{at}:</span>
                  {#if url}
                    <a class="quiet-link truncate" href={url} rel="noreferrer">{name}</a>
                  {:else}
                    <span class="truncate">{name}</span>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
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
        </div>
      </div>
      <div class="flex flex-wrap items-end gap-x-10 gap-y-5 max-sm:w-full">
        {#key profile.username}
          <NowPlaying {profile} class="w-full sm:w-84" />
        {/key}
        <dl class="flex flex-wrap gap-x-10 gap-y-3">
          <Stat label="Plays" icon={Play} value={profile.plays} />
          <Stat label="Listening time" icon={Clock} {...time} />
        </dl>
      </div>
    </div>
    <Tabs label="Profile" {tabs} />
  </header>
  {@render children()}
</div>
