<script lang="ts">
  import Play from "@tabler/icons-svelte-runes/icons/player-play";
  import Trophy from "@tabler/icons-svelte-runes/icons/trophy";
  import Flame from "@tabler/icons-svelte-runes/icons/flame";
  import Message from "@tabler/icons-svelte-runes/icons/message";
  import History from "@tabler/icons-svelte-runes/icons/history";
  import Clock from "@tabler/icons-svelte-runes/icons/clock";
  import Music from "@tabler/icons-svelte-runes/icons/music";
  import Disc from "@tabler/icons-svelte-runes/icons/disc";
  import Microphone from "@tabler/icons-svelte-runes/icons/microphone-2";
  import Title from "#lib/components/Title.svelte";
  import UserCircle from "@tabler/icons-svelte-runes/icons/user-circle";
  import ArtGrid from "#lib/components/ArtGrid.svelte";
  import Block from "#lib/components/Block.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import PlayRow from "#lib/components/PlayRow.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Shouts from "#lib/components/Shouts.svelte";
  import Sparkline from "#lib/components/Sparkline.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import { plural } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";
  import { periodNames } from "#lib/period.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data, form } = $props();

  const days = (value: number) => plural(value, "day");

  const name = $derived(nameOf(data.profile));
  const base = $derived(`/user/${data.profile.username}`);
  const span = $derived(
    data.period === "all" ? "" : ` in the last ${periodNames[data.period].toLowerCase()}`,
  );
</script>

<Head
  title={name}
  description="What {name} listens to: {plural(data.profile.plays, 'play')} on {data.site.name}."
/>

{#snippet shouts()}
  <section class="flex min-w-0 flex-col gap-3">
    <div class="flex items-baseline justify-between">
      <Title icon={Message}>Shouts</Title>
      <a class="link text-small" href="{base}/shouts">All shouts</a>
    </div>
    <Block of={data.shouts}>
      {#snippet children(found)}
        <Shouts
          items={found.items}
          profile={data.profile}
          viewer={data.username}
          message={(form && "message" in form && form.message) || null}
          now={data.now}
          timeZone={data.timeZone}
        />
      {/snippet}
    </Block>
  </section>
{/snippet}

{#snippet lastPlays()}
  {#if data.profile.plays === 0}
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
  {:else}
    <section class="flex min-w-0 flex-col gap-3">
      <div class="flex items-baseline justify-between">
        <Title icon={History}>Last plays</Title>
        <a class="link text-small" href="{base}/library">All plays</a>
      </div>
      <ul class="card">
        {#each data.recent as play (play.id)}
          <PlayRow {play} now={data.now} timeZone={data.timeZone} owner={data.own} />
        {/each}
      </ul>
    </section>
  {/if}
{/snippet}

<div class="sections">
  <!-- The shouts keep their place: without a text about them, the last plays stand beside. -->
  <div class="grid items-start gap-x-5 gap-y-12 lg:grid-cols-[3fr_2fr]">
    {#if data.about}
      <section class="flex min-w-0 flex-col gap-3">
        <Title icon={UserCircle}>About me</Title>
        <div class="card about" dir="auto">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- `renderAbout` made it safe -->
          {@html data.about}
        </div>
      </section>
    {:else}
      {@render lastPlays()}
    {/if}
    {@render shouts()}
  </div>

  {#if data.profile.plays > 0}
    <div class="flex flex-col gap-5">
      <PeriodPicker current={data.period} />
      {#if data.summary.plays === 0}
        <Empty>No plays{span}. <a class="link" href="?period=all">See all time</a></Empty>
      {:else}
        <dl class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Plays" icon={Play} value={data.summary.plays}>
            <!-- As high as the line, which arrives later. -->
            <div class="mt-1 min-h-8">
              {#await data.trend then trend}
                {#if trend.value}<Sparkline {...trend.value} />{/if}
              {/await}
            </div>
          </Stat>
          <Stat label="Artists" icon={Microphone} value={data.summary.artists} />
          <Stat label="Albums" icon={Disc} value={data.summary.albums} />
          <Stat label="Tracks" icon={Music} value={data.summary.tracks} />
          <Stat
            label="Longest streak"
            icon={Trophy}
            value={data.summary.longest_streak_days}
            format={days}
          />
          <Stat
            label="Current streak"
            icon={Flame}
            value={data.summary.current_streak_days}
            format={days}
          />
        </dl>
      {/if}
    </div>

    {#if data.summary.plays > 0}
      <section class="flex flex-col gap-3">
        <Title icon={Microphone}>Top artists</Title>
        <Block of={data.artists} height="h-80 lg:h-[494px]">
          {#snippet children(top)}<ArtGrid items={ranked("artists", top.items)} />{/snippet}
        </Block>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-baseline justify-between">
          <Title icon={Disc}>Top albums</Title>
          <a class="link text-small" href="{base}/collage?period={data.period}">Make a collage</a>
        </div>
        <Block of={data.albums} height="h-80 lg:h-[536px]">
          {#snippet children(top)}<ArtGrid items={ranked("albums", top.items)} />{/snippet}
        </Block>
      </section>

      <div class="grid gap-5 lg:grid-cols-2">
        <section class="flex min-w-0 flex-col gap-3">
          <Title icon={Music}>Top tracks</Title>
          <Block of={data.tracks} height="h-96">
            {#snippet children(top)}
              <div class="card"><RankList items={ranked("tracks", top.items)} /></div>
            {/snippet}
          </Block>
        </section>
        <section class="flex min-w-0 flex-col gap-3">
          <Title icon={Clock}>Listening clock</Title>
          <Block of={data.hours} height="h-96">
            {#snippet children(hours)}
              <div class="card"><ListeningClock {hours} class="mx-auto max-w-sm" /></div>
            {/snippet}
          </Block>
        </section>
      </div>
    {/if}
  {/if}

  {#if data.about}{@render lastPlays()}{/if}
</div>
