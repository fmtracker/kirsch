<script lang="ts">
  import Dashboard from "phosphor-svelte/lib/SquaresFourIcon";
  import Book from "phosphor-svelte/lib/BookOpenIcon";
  import Trophy from "phosphor-svelte/lib/TrophyIcon";
  import Report from "phosphor-svelte/lib/ChartPieSliceIcon";
  import Heart from "phosphor-svelte/lib/HeartIcon";
  import Playlists from "phosphor-svelte/lib/PlaylistIcon";
  import Finish from "phosphor-svelte/lib/FlagCheckeredIcon";
  import Gift from "phosphor-svelte/lib/GiftIcon";
  import Play from "phosphor-svelte/lib/PlayIcon";
  import Clock from "phosphor-svelte/lib/ClockIcon";
  import { page } from "$app/state";
  import Avatar from "#lib/components/Avatar.svelte";
  import Badges from "#lib/components/Badges.svelte";
  import Flag from "#lib/components/Flag.svelte";
  import FollowButton from "#lib/components/FollowButton.svelte";
  import Button from "#lib/components/Button.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import NowPlaying from "#lib/components/NowPlaying.svelte";
  import ProfileBackground from "#lib/components/ProfileBackground.svelte";
  import UseTheme from "#lib/components/UseTheme.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Tabs from "#lib/components/Tabs.svelte";
  import TasteMeter from "#lib/components/TasteMeter.svelte";
  import { accentStyle, livingStyle } from "#lib/accent.ts";
  import { count, date, listeningTime } from "#lib/format.ts";
  import { colorFrom } from "#lib/living.svelte.ts";
  import { nameOf, ownImage } from "#lib/people.ts";
  import { bannerShape, coverOf, still } from "#lib/picture.ts";
  import type { NowPlaying as Listen } from "#lib/server/femme/schemas.ts";
  import { fontAddress, fontStyle, googleFont, isStandard, themeData } from "#lib/theme.ts";
  import { serviceOf } from "#lib/services.ts";

  let { data, children } = $props();

  const profile = $derived(data.profile);

  // Until the page has heard what plays, what it was loaded with counts.
  let heard = $state.raw<Listen | null>(null);
  const play = $derived(heard ?? profile.now_playing ?? profile.last_played);
  const covers = $derived.by(() => {
    if (profile.accent_from === "week")
      return data.week.map((id) => `/art/albums/${id}?size=small`);
    return profile.accent_from === "cover" && play ? [coverOf(play)] : [];
  });
  const living = colorFrom(() => covers);
  const time = $derived(
    listeningTime(profile.listening_ms, profile.unknown_duration_plays, profile.plays),
  );
  const font = $derived(googleFont(profile.theme));
  const base = $derived(`/user/${profile.username}`);
  const tabs = $derived(
    [
      { path: "", name: "Overview", icon: Dashboard },
      { path: "/library", name: "Library", icon: Book },
      { path: "/top/artists", name: "Top", icon: Trophy },
      { path: "/report", name: "Report", icon: Report },
      { path: "/loved", name: "Loved", icon: Heart },
      {
        path: "/playlists",
        name: "Playlists",
        icon: Playlists,
      },
      { path: "/milestones", name: "Milestones", icon: Finish },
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

<svelte:head>
  {#if font}<link rel="stylesheet" href={fontAddress(font)} />{/if}
</svelte:head>

<div
  class={["themed flex flex-col gap-8", profile.accent_from && "living"]}
  {...themeData(profile.theme)}
  style={[
    profile.accent_from
      ? livingStyle(living.current ?? data.site.accent)
      : accentStyle(profile.accent_color),
    fontStyle(profile.theme),
  ]
    .filter(Boolean)
    .join("; ")}
>
  <header class="relative flex flex-col gap-5">
    {#if profile.background}
      <ProfileBackground image={profile.background} blur={profile.background_blur} />
    {:else if covers.length > 0}
      <Backdrop {covers} />
    {:else if profile.banner}
      <Backdrop image={profile.banner} />
    {:else if data.topArtist !== null}
      <Backdrop kind="artists" id={data.topArtist} />
    {/if}
    {#if profile.banner}
      <img
        {@attach still()}
        src={ownImage(profile.banner)}
        alt=""
        class={["w-full rounded-xl object-cover", bannerShape]}
      />
    {/if}
    <!-- The name takes more lines before what plays goes below it, which only a phone has no room to avoid. -->
    <div class="flex items-end justify-between gap-5 max-sm:flex-wrap">
      <div class="flex min-w-0 flex-col gap-3">
        {#if profile.avatar || profile.banner}
          <Avatar
            person={profile}
            size={112}
            class={profile.banner ? "-mt-20 self-start ring-4 ring-void" : ""}
          />
        {/if}
        <div class="flex min-w-0 flex-col gap-3">
          <h1>
            <!-- No space between them: how wide it is depends on the font of the theme. -->
            {nameOf(profile)}{#if profile.country}
              <span class="ml-[0.2em]"><Flag country={profile.country} /></span>
            {/if}
          </h1>
          <div class="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-cloud">
            {#if profile.display_name}<span class="text-smoke">@{profile.username}</span>{/if}
            <a class="quiet-link" href="{base}/followers">
              <span class="font-medium text-white tabular-nums">{count(profile.followers)}</span>
              {profile.followers === 1 ? "follower" : "followers"}
            </a>
            <a class="quiet-link" href="{base}/following">
              <span class="font-medium text-white tabular-nums">{count(profile.following)}</span>
              following
            </a>
          </div>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-small">
            {#if data.username && !data.own}
              <FollowButton
                username={profile.username}
                name={nameOf(profile)}
                follows={profile.you?.follows ?? false}
                followedBy={profile.you?.followed_by ?? false}
              />
              {#if !isStandard(profile.theme)}<UseTheme username={profile.username} />{/if}
            {/if}
            {#if data.own}<Button small href="/settings/profile">Edit profile</Button>{/if}
            {#if data.sharedTaste !== null}
              <TasteMeter percent={data.sharedTaste} href="{base}/compare" />
            {:else}
              <a class="link" href="{base}/compare">
                {data.username && !data.own ? "Compare with you" : "Compare with someone"}
              </a>
            {/if}
          </div>
        </div>
      </div>
      <div class="flex gap-x-10 gap-y-5 max-lg:flex-col max-sm:w-full sm:shrink-0 lg:items-end">
        {#key profile.username}
          <NowPlaying {profile} onshow={(play) => (heard = play)} class="w-full sm:w-84" />
        {/key}
        <dl class="flex flex-wrap gap-x-10 gap-y-3">
          <Stat label="Plays" icon={Play} value={profile.plays} />
          <Stat label="Listening time" icon={Clock} {...time} />
        </dl>
      </div>
    </div>
    <!-- In a row of their own, so that however many there are, what plays stays in its place. -->
    {#if data.badges.length > 0 || profile.connections.length > 0}
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        {#if data.badges.length > 0}<Badges items={data.badges} />{/if}
        {#if profile.connections.length > 0}
          <ul class="flex flex-wrap gap-x-4 gap-y-1 text-small text-cloud" aria-label="Connections">
            {#each profile.connections as { service, name, url } (service)}
              {const { name: at, icon: Mark, color } = $derived(serviceOf(service))}
              <li class="flex min-w-0 items-center gap-1.5">
                <Mark size={16} weight="fill" {color} aria-hidden="true" class="shrink-0" />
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
      </div>
    {/if}
    <Tabs label="Profile" {tabs} />
  </header>
  {@render children()}
  <div class="flex flex-wrap gap-x-4 gap-y-1 text-small text-cloud">
    <p>Member since {date(profile.created_at, data.timeZone)}</p>
    {#if profile.theme.by}
      <p>Theme by <a class="link" href="/user/{profile.theme.by}">{profile.theme.by}</a></p>
    {/if}
  </div>
</div>
