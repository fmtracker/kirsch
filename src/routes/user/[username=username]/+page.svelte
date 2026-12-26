<script lang="ts">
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
  description="What {name} listens to: {plural(data.profile.plays, 'play')} on fmtracker."
/>

<div class="sections">
  {#if data.about}
    <section class="flex flex-col gap-3">
      <h2>About me</h2>
      <div class="card about" dir="auto">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- `renderAbout` made it safe -->
        {@html data.about}
      </div>
    </section>
  {/if}

  {#if data.profile.plays === 0}
    <Empty>
      {#if data.own}
        No plays yet. <a class="link" href="/settings/players">Connect a player</a> or
        <a class="link" href="/settings/import">import your history</a>.
      {:else}
        {name} has not played anything yet.
      {/if}
    </Empty>
  {:else}
    <div class="flex flex-col gap-5">
      <PeriodPicker current={data.period} />
      {#if data.summary.plays === 0}
        <Empty>No plays{span}. <a class="link" href="?period=all">See all time</a></Empty>
      {:else}
        <dl class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Plays" value={data.summary.plays}>
            {#await data.trend then trend}
              {#if trend.value}<Sparkline {...trend.value} />{/if}
            {/await}
          </Stat>
          <Stat label="Artists" value={data.summary.artists} />
          <Stat label="Albums" value={data.summary.albums} />
          <Stat label="Tracks" value={data.summary.tracks} />
          <Stat label="Longest streak" value={data.summary.longest_streak_days} format={days} />
          <Stat label="Current streak" value={data.summary.current_streak_days} format={days} />
        </dl>
      {/if}
    </div>

    {#if data.summary.plays > 0}
      <section class="flex flex-col gap-3">
        <h2>Top artists</h2>
        <Block of={data.artists} height="h-80">
          {#snippet children(top)}<ArtGrid items={ranked("artists", top.items)} />{/snippet}
        </Block>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-baseline justify-between">
          <h2>Top albums</h2>
          <a class="link text-small" href="{base}/collage?period={data.period}">Make a collage</a>
        </div>
        <Block of={data.albums} height="h-80">
          {#snippet children(top)}<ArtGrid items={ranked("albums", top.items)} />{/snippet}
        </Block>
      </section>

      <div class="grid gap-5 lg:grid-cols-2">
        <section class="flex min-w-0 flex-col gap-3">
          <h2>Top tracks</h2>
          <Block of={data.tracks} height="h-96">
            {#snippet children(top)}
              <div class="card"><RankList items={ranked("tracks", top.items)} /></div>
            {/snippet}
          </Block>
        </section>
        <section class="flex min-w-0 flex-col gap-3">
          <h2>Listening clock</h2>
          <Block of={data.hours} height="h-96">
            {#snippet children(hours)}
              <div class="card"><ListeningClock {hours} class="mx-auto max-w-sm" /></div>
            {/snippet}
          </Block>
        </section>
      </div>
    {/if}

    <section class="flex flex-col gap-3">
      <div class="flex items-baseline justify-between">
        <h2>Last plays</h2>
        <a class="link text-small" href="{base}/library">All plays</a>
      </div>
      <ul class="card">
        {#each data.recent as play (play.id)}
          <PlayRow {play} now={data.now} timeZone={data.timeZone} owner={data.own} />
        {/each}
      </ul>
    </section>
  {/if}

  <section class="flex flex-col gap-3">
    <div class="flex items-baseline justify-between">
      <h2>Shouts</h2>
      <a class="link text-small" href="{base}/shouts">All shouts</a>
    </div>
    <Block of={data.shouts}>
      {#snippet children(shouts)}
        <Shouts
          items={shouts.items}
          profile={data.profile}
          viewer={data.username}
          message={(form && "message" in form && form.message) || null}
          now={data.now}
          timeZone={data.timeZone}
        />
      {/snippet}
    </Block>
  </section>
</div>
