<script lang="ts">
  import { page } from "$app/state";
  import Bars from "#lib/components/Bars.svelte";
  import Block from "#lib/components/Block.svelte";
  import Compared from "#lib/components/Compared.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Head from "#lib/components/Head.svelte";
  import Heatmap from "#lib/components/Heatmap.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import RankHistory from "#lib/components/RankHistory.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import RankMoves from "#lib/components/RankMoves.svelte";
  import Weekdays from "#lib/components/Weekdays.svelte";
  import WorldMap from "#lib/components/WorldMap.svelte";
  import { bucketLabel, count, listeningTime } from "#lib/format.ts";
  import { withQuery } from "#lib/page.ts";
  import { periodNames } from "#lib/period.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const span = $derived(data.period === "365d" ? "year" : periodNames[data.period].toLowerCase());
  const time = $derived(
    listeningTime(
      data.summary.listening_ms,
      data.summary.unknown_duration_plays,
      data.summary.plays,
    ),
  );
  const totals = $derived([
    { key: "plays" as const, label: "Plays", value: count(data.summary.plays), note: null },
    { key: "listening_ms" as const, label: "Listening time", value: time.value, note: time.note },
    { key: "artists" as const, label: "Artists", value: count(data.summary.artists), note: null },
    { key: "albums" as const, label: "Albums", value: count(data.summary.albums), note: null },
    { key: "tracks" as const, label: "Tracks", value: count(data.summary.tracks), note: null },
  ]);
  const views = [
    { view: "overview", name: "Overview" },
    { view: "artists", name: "Artists" },
    { view: "when", name: "When" },
  ];
</script>

<Head title="{data.profile.username}: report" description="How {data.profile.username} listens." />

<div class="sections">
  <div class="flex flex-wrap gap-3">
    <Filter
      label="Part of the report"
      options={views.map(({ view, name }) => ({
        href: withQuery(page.url, { view }),
        name,
        current: view === data.view,
      }))}
    />
    <PeriodPicker current={data.period} />
  </div>
  {#if data.summary.plays === 0}
    <Empty>
      No plays to report on.
      <a class="link" href={withQuery(page.url, { period: "all" })}>See all time</a>
    </Empty>
  {:else if data.overview}
    {const part = $derived(data.overview)}
    <dl class="grid grid-cols-2 gap-5 lg:grid-cols-5">
      {#each totals as total (total.key)}
        <div>
          <dt class="text-small text-smoke">{total.label}</dt>
          <dd class="text-title font-medium text-white tabular-nums">{total.value}</dd>
          {#if total.note}
            <dd class="text-caption text-smoke">{total.note}</dd>
          {/if}
          {#if part.previous}
            {#await part.previous then previous}
              {#if previous.value}
                <dd>
                  <Compared
                    now={data.summary[total.key]}
                    before={previous.value[total.key]}
                    {span}
                  />
                </dd>
              {/if}
            {/await}
          {/if}
        </div>
      {/each}
    </dl>

    <section class="flex flex-col gap-3">
      <h2>Plays over time</h2>
      <Block of={part.activity} height="h-56">
        {#snippet children(activity)}
          <div class="card">
            <Bars
              name="Plays by {activity.bucket}"
              points={activity.values.map((b) => ({
                label: bucketLabel(b.bucket, activity.bucket),
                value: b.plays,
              }))}
            />
          </div>
        {/snippet}
      </Block>
    </section>

    <section class="flex flex-col gap-3">
      <h2>Where the music comes from</h2>
      <Block of={part.countries} height="h-96">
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
    </section>

    <div class="grid gap-5 lg:grid-cols-3">
      {#each
        [
          { title: "Top genres", kind: "genres" as const, of: part.genres },
          { title: "Top countries", kind: "countries" as const, of: part.countries },
          { title: "Release years", kind: "years" as const, of: part.years },
        ] as list (list.kind)
      }
        <section class="flex min-w-0 flex-col gap-3">
          <h2>{list.title}</h2>
          <Block of={list.of} height="h-96">
            {#snippet children(top)}
              <div class="card">
                <RankList items={ranked(list.kind, top.items.slice(0, 10))} />
                {#if top.items.length === 0}
                  <p class="text-small text-cloud">Not known yet.</p>
                {/if}
              </div>
            {/snippet}
          </Block>
        </section>
      {/each}
    </div>
  {:else if data.artists}
    {const part = $derived(data.artists)}

    <section class="flex flex-col gap-3">
      <h2>Top artists, month by month</h2>
      <Block of={part.months} height="h-96">
        {#snippet children(months)}
          <div class="card">
            {#if months.length > 1}
              <RankHistory {months} />
            {:else}
              <p class="text-small text-cloud">This needs plays in more than one month.</p>
            {/if}
          </div>
        {/snippet}
      </Block>
    </section>

    {#if part.moves}
      <section class="flex flex-col gap-3">
        <h2>Who rose and who fell</h2>
        <Block of={part.moves} height="h-96">
          {#snippet children(lists)}
            <div class="card">
              {#if lists.before.length > 0}
                <RankMoves {...lists} {span} />
              {:else}
                <p class="text-small text-cloud">Nothing played in the {span} before.</p>
              {/if}
            </div>
          {/snippet}
        </Block>
      </section>
    {/if}
  {:else if data.when}
    {const part = $derived(data.when)}

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="flex min-w-0 flex-col gap-3">
        <h2>Listening clock</h2>
        <Block of={part.hours} height="h-96">
          {#snippet children(hours)}
            <div class="card"><ListeningClock {hours} class="mx-auto max-w-sm" /></div>
          {/snippet}
        </Block>
      </section>
      <section class="flex min-w-0 flex-col gap-3">
        <h2>Weekdays</h2>
        <Block of={part.weekdays} height="h-96">
          {#snippet children(days)}
            <div class="card flex-1"><Weekdays {days} /></div>
          {/snippet}
        </Block>
      </section>
    </div>

    <section class="flex flex-col gap-3">
      <h2>The last year</h2>
      <Block of={part.year}>
        {#snippet children(days)}
          <div class="card">
            <Heatmap
              {days}
              href={(date) => `/user/${data.profile.username}/library?from=${date}&to=${date}`}
            />
          </div>
        {/snippet}
      </Block>
    </section>
  {/if}
</div>
