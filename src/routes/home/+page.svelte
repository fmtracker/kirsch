<script lang="ts">
  import ArtGrid from "#lib/components/ArtGrid.svelte";
  import Block from "#lib/components/Block.svelte";
  import Compared from "#lib/components/Compared.svelte";
  import Count from "#lib/components/Count.svelte";
  import Following from "#lib/components/Following.svelte";
  import Head from "#lib/components/Head.svelte";
  import NowPlaying from "#lib/components/NowPlaying.svelte";
  import OnThisDay from "#lib/components/OnThisDay.svelte";
  import People from "#lib/components/People.svelte";
  import PlayRow from "#lib/components/PlayRow.svelte";
  import Recommended from "#lib/components/Recommended.svelte";
  import Sparkline from "#lib/components/Sparkline.svelte";
  import Start from "#lib/components/Start.svelte";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();
</script>

<Head title="Home" description="Your week on fmtracker." />

<div class="sections">
  {#if !data.week}
    <h1>Hello, {data.name}</h1>
    <Start />
  {:else}
    {const week = $derived(data.week)}
    <div class="flex flex-col gap-5">
      <h1>Hello, {data.name}</h1>
      <NowPlaying username={data.name} initial={week.nowPlaying} />
      <dl class="flex flex-wrap gap-x-10 gap-y-3">
        {#each
          [
            ["Plays this week", "plays"],
            ["Artists", "artists"],
            ["Tracks", "tracks"],
          ] as const as [label, key] (key)
        }
          <div>
            <dt class="text-small text-smoke">{label}</dt>
            <dd class="text-title font-medium text-white tabular-nums">
              <Count value={week.summary[key]} />
            </dd>
            {#await week.previous then previous}
              {#if previous.value}
                <dd>
                  <Compared now={week.summary[key]} before={previous.value[key]} span="week" />
                </dd>
              {/if}
            {/await}
            {#if key === "plays"}
              {#await week.trend then trend}
                {#if trend.value}
                  <dd><Sparkline {...trend.value} /></dd>
                {/if}
              {/await}
            {/if}
          </div>
        {/each}
      </dl>
    </div>

    <section class="flex flex-col gap-3">
      <div class="flex items-baseline justify-between">
        <h2>Last plays</h2>
        <a class="link text-small" href="/user/{data.name}/library">All plays</a>
      </div>
      <ul class="card">
        {#each week.recent as play (play.id)}
          <PlayRow {play} now={data.now} timeZone={data.timeZone} owner />
        {/each}
      </ul>
    </section>

    <section class="flex flex-col gap-3">
      <div class="flex items-baseline justify-between">
        <h2>People you follow</h2>
        <a class="link text-small" href="/user/{data.name}/following">Everyone</a>
      </div>
      <Block of={week.following}>
        {#snippet children(following)}
          {#if following.items.length > 0}
            <Following people={following.items} now={data.now} timeZone={data.timeZone} />
          {:else}
            <p class="text-cloud">
              Follow someone on their profile to see here what they play.
              <a class="link" href="/discover">Find people with your taste</a>
            </p>
          {/if}
        {/snippet}
      </Block>
    </section>

    {#await week.onThisDay then days}
      {#if days.value && days.value.length > 0}
        <section class="flex flex-col gap-3">
          <h2>On this day</h2>
          <OnThisDay username={data.name} days={days.value} />
        </section>
      {/if}
    {/await}

    <section class="flex flex-col gap-3">
      <h2>Top artists this week</h2>
      <Block of={week.artists} height="h-80">
        {#snippet children(top)}
          <ArtGrid items={ranked("artists", top.items)} />
          {#if top.items.length === 0}
            <p class="text-cloud">Nothing played this week.</p>
          {/if}
        {/snippet}
      </Block>
    </section>

    <section class="flex flex-col gap-3">
      <div class="flex items-baseline justify-between">
        <h2>For you</h2>
        <a class="link text-small" href="/discover">Discover more</a>
      </div>
      <Block of={week.recommended}>
        {#snippet children(recommended)}
          {#if recommended.items.length > 0}
            <Recommended kind="artists" items={recommended.items} />
          {:else}
            <p class="text-cloud">
              {recommended.status === "ready"
                ? "Nothing new to suggest yet."
                : "Recommendations start at about 20 plays."}
            </p>
          {/if}
        {/snippet}
      </Block>
    </section>

    <section class="flex flex-col gap-3">
      <h2>People with similar taste</h2>
      <Block of={week.people}>
        {#snippet children(people)}
          {#if people.length > 0}
            <People people={people.slice(0, 4)} />
          {:else}
            <p class="text-cloud">Nobody yet. This needs public profiles with music in common.</p>
          {/if}
        {/snippet}
      </Block>
    </section>
  {/if}
</div>
