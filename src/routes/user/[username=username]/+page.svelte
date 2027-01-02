<script lang="ts">
  import Play from "phosphor-svelte/lib/PlayIcon";
  import Trophy from "phosphor-svelte/lib/TrophyIcon";
  import Flame from "phosphor-svelte/lib/FlameIcon";
  import Music from "phosphor-svelte/lib/MusicNotesIcon";
  import Disc from "phosphor-svelte/lib/VinylRecordIcon";
  import Microphone from "phosphor-svelte/lib/MicrophoneStageIcon";
  import { type BlockType, blocks, isTimed, widths } from "#lib/blocks.ts";
  import Art from "#lib/components/Art.svelte";
  import ArtGrid from "#lib/components/ArtGrid.svelte";
  import Block from "#lib/components/Block.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Eras from "#lib/components/Eras.svelte";
  import Head from "#lib/components/Head.svelte";
  import Heatmap from "#lib/components/Heatmap.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import PlaylistGrid from "#lib/components/PlaylistGrid.svelte";
  import PlayRow from "#lib/components/PlayRow.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Shared from "#lib/components/Shared.svelte";
  import Shelf from "#lib/components/Shelf.svelte";
  import Shouts from "#lib/components/Shouts.svelte";
  import Song from "#lib/components/Song.svelte";
  import Sparkline from "#lib/components/Sparkline.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Title from "#lib/components/Title.svelte";
  import Weekdays from "#lib/components/Weekdays.svelte";
  import WorldMap from "#lib/components/WorldMap.svelte";
  import { embeds } from "#lib/embeds.ts";
  import { asImage } from "#lib/emblem.ts";
  import { plural } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";
  import { periodNames } from "#lib/period.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const days = (value: number) => plural(value, "day");

  const name = $derived(nameOf(data.profile));
  const base = $derived(`/user/${data.profile.username}`);
  const span = $derived(
    data.period === "all" ? "" : ` in the last ${periodNames[data.period].toLowerCase()}`,
  );

  /** The one that has the choice of the period, which stands above all it counts for. */
  const firstTimed = $derived(data.layout.find(({ type }) => isTimed(type))?.type);
  const mine = $derived(
    new Set(data.layout.filter((block) => block.visibility === "me").map((block) => block.type)),
  );
  const quiet = $derived(data.summary?.plays === 0);

  function hasContent(type: BlockType): boolean {
    if (type === "song") return !!data.pins?.track;
    if (type === "shelf") return !!data.pins?.albums.length;
    if (type === "about") return data.about !== null;
    if (type === "eras") return data.eras.length > 0;
    if (type === "emblem") return data.emblem !== null;
    if (type === "loved") return data.loved.length > 0;
    if (type === "playlists") return data.playlists.length > 0;
    if (type === "shouts" || type === "plays") return true;
    if (data.profile.plays === 0) return false;
    return !isTimed(type) || !quiet || type === firstTimed;
  }
  const shown = $derived(data.layout.filter(({ type }) => hasContent(type)));
</script>

<Head
  title={name}
  description="What {name} listens to: {plural(data.profile.plays, 'play')} on {data.site.name}."
/>

{#snippet heading(type: BlockType, href?: string, more?: string)}
  <div class="flex items-baseline justify-between gap-3">
    <Title icon={blocks[type].icon}>
      {blocks[type].name}{#if mine.has(type)}
        <span class="ml-1 text-small text-smoke">Only you see this</span>
      {/if}
    </Title>
    {#if href}<a class="link shrink-0 text-small" {href}>{more}</a>{/if}
  </div>
{/snippet}

{#snippet noPlays()}
  <Empty>
    {#if data.own}
      No plays yet. <a class="link" href="/settings/players">Connect a player</a>{#if
        data.site.features.imports
      }
        or <a class="link" href="/settings/import">import your history</a>
      {/if}.
    {:else}
      {name} has not played anything yet.
    {/if}
  </Empty>
{/snippet}

{#snippet stats(summary: NonNullable<typeof data.summary>)}
  <div class="@container">
    <dl class="grid grid-cols-2 gap-5 @xl:grid-cols-3 @4xl:grid-cols-6">
      <Stat label="Plays" icon={Play} value={summary.plays}>
        <!-- As high as the line, which arrives later. -->
        <div class="mt-1 min-h-8">
          {#await data.trend then trend}
            {#if trend?.value}<Sparkline {...trend.value} />{/if}
          {/await}
        </div>
      </Stat>
      <Stat label="Artists" icon={Microphone} value={summary.artists} />
      <Stat label="Albums" icon={Disc} value={summary.albums} />
      <Stat label="Tracks" icon={Music} value={summary.tracks} />
      <Stat
        label="Longest streak"
        icon={Trophy}
        value={summary.longest_streak_days}
        format={days}
      />
      <Stat label="Current streak" icon={Flame} value={summary.current_streak_days} format={days} />
    </dl>
  </div>
{/snippet}

{#snippet part(type: BlockType)}
  {#if type === "stats" && data.summary}
    <!-- The only block without a heading to say it. -->
    {#if mine.has(type)}<p class="text-small text-smoke">Only you see this</p>{/if}
    {@render stats(data.summary)}
  {:else if type === "plays" && data.profile.plays === 0}
    {@render noPlays()}
  {:else}
    <section class="flex min-w-0 flex-col gap-3">
      {#if type === "song" && data.pins?.track}
        {@render heading(type)}
        <Song track={data.pins.track} timeZone={data.timeZone} />
      {:else if type === "shelf" && data.pins}
        {@render heading(type)}
        <Shelf albums={data.pins.albums} />
      {:else if type === "eras"}
        {@render heading(type)}
        <Eras eras={data.eras} {base} />
      {:else if type === "emblem" && data.emblem}
        {@render heading(type)}
        <img
          src={asImage(data.emblem)}
          alt="Drawn from the genres {name} plays, and when"
          width="512"
          height="512"
          class="mx-auto h-auto w-full max-w-sm rounded-xl"
        />
      {:else if type === "about"}
        {@render heading(type)}
        <div class="card about" dir="auto" {@attach embeds}>
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- `renderAbout` made it safe -->
          {@html data.about}
        </div>
      {:else if type === "shouts" && data.shouts}
        {@render heading(type, `${base}/shouts`, "All shouts")}
        <Block of={data.shouts}>
          {#snippet children(found)}
            <Shouts
              items={found.items}
              profile={data.profile}
              viewer={data.username}
              now={data.now}
              timeZone={data.timeZone}
            />
          {/snippet}
        </Block>
      {:else if type === "plays"}
        {@render heading(type, `${base}/library`, "All plays")}
        <ul class="card">
          {#each data.recent as play (play.id)}
            <PlayRow {play} now={data.now} timeZone={data.timeZone} owner={data.own} />
          {/each}
        </ul>
      {:else if type === "artists" && data.artists}
        {@render heading(type)}
        <Block of={data.artists} height="h-80 lg:h-[494px]">
          {#snippet children(top)}<ArtGrid items={ranked("artists", top.items)} />{/snippet}
        </Block>
      {:else if type === "albums" && data.albums}
        {@render heading(type, `${base}/collage?period=${data.period}`, "Make a collage")}
        <Block of={data.albums} height="h-80 lg:h-[536px]">
          {#snippet children(top)}<ArtGrid items={ranked("albums", top.items)} />{/snippet}
        </Block>
      {:else if type === "tracks" && data.tracks}
        {@render heading(type)}
        <Block of={data.tracks} height="h-96">
          {#snippet children(top)}
            <div class="card"><RankList items={ranked("tracks", top.items)} /></div>
          {/snippet}
        </Block>
      {:else if type === "genres" && data.genres}
        {@render heading(type)}
        <Block of={data.genres} height="h-96">
          {#snippet children(top)}
            <div class="card">
              <RankList items={ranked("genres", top.items)} />
              {#if top.items.length === 0}
                <p class="text-small text-cloud">Not known yet.</p>
              {/if}
            </div>
          {/snippet}
        </Block>
      {:else if type === "countries" && data.countries}
        {@render heading(type)}
        <Block of={data.countries} height="h-96">
          {#snippet children(top)}
            <div class="card">
              {#if top.items.length > 0}
                <WorldMap countries={top.items} />
              {:else}
                <p class="text-small text-cloud">Not known yet.</p>
              {/if}
            </div>
          {/snippet}
        </Block>
      {:else if type === "clock" && data.hours}
        {@render heading(type)}
        <Block of={data.hours} height="h-96">
          {#snippet children(hours)}
            <div class="card"><ListeningClock {hours} class="mx-auto max-w-sm" /></div>
          {/snippet}
        </Block>
      {:else if type === "weekdays" && data.weekdays}
        {@render heading(type)}
        <Block of={data.weekdays} height="h-96">
          {#snippet children(week)}
            <div class="card"><Weekdays days={week} /></div>
          {/snippet}
        </Block>
      {:else if type === "year" && data.year}
        {@render heading(type)}
        <Block of={data.year}>
          {#snippet children(year)}
            <div class="card">
              <Heatmap days={year} href={(date) => `${base}/library?from=${date}&to=${date}`} />
            </div>
          {/snippet}
        </Block>
      {:else if type === "loved"}
        {@render heading(type, `${base}/loved`, "All loved")}
        <ul class="card">
          {#each data.loved as track (track.id)}
            <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
              <Art kind="tracks" id={track.id} size={48} />
              <span class="min-w-0 flex-1">
                <a class="quiet-link block truncate text-white" href="/track/{track.id}">
                  {track.name}
                </a>
                <span class="block truncate text-small text-cloud">{track.artist}</span>
              </span>
            </li>
          {/each}
        </ul>
      {:else if type === "playlists"}
        {@render heading(type, `${base}/playlists`, "All playlists")}
        <PlaylistGrid playlists={data.playlists.slice(0, 10)} username={data.profile.username} />
      {/if}
    </section>
  {/if}
{/snippet}

{#if data.own && data.pins && !data.pins.track && data.pins.albums.length === 0}
  <p class="mb-8 text-small text-cloud">
    <a class="link" href="/settings/shelf">Pin the albums and the song</a> that mean the most to
    you. They show here.
  </p>
{/if}
{#if data.shared}<Shared shared={data.shared} {name} compare="{base}/compare" />{/if}
<div class="arrangement">
  {#each shown as { type, width } (type)}
    <div class="flex flex-col gap-5" style:--share={widths[width].share}>
      {#if type === firstTimed}
        <PeriodPicker current={data.period} />
        {#if quiet}
          <Empty>No plays{span}. <a class="link" href="?period=all">See all time</a></Empty>
        {/if}
      {/if}
      {#if !isTimed(type) || !quiet}{@render part(type)}{/if}
    </div>
  {:else}
    <Empty>{data.own ? "Nothing shows here yet." : `${name} shows nothing here.`}</Empty>
  {/each}
</div>
