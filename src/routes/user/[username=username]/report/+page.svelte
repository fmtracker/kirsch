<script lang="ts">
  import Bars from "#lib/components/Bars.svelte";
  import Block from "#lib/components/Block.svelte";
  import Compared from "#lib/components/Compared.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Heatmap from "#lib/components/Heatmap.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import { bucketLabel, count, listeningTime } from "#lib/format.ts";
  import { periodNames } from "#lib/period.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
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
  const lists = $derived([
    { title: "Top genres", kind: "genres" as const, of: data.genres },
    { title: "Top countries", kind: "countries" as const, of: data.countries },
    { title: "Release years", kind: "years" as const, of: data.years },
  ]);
</script>

<Head title="{data.profile.username}: report" description="How {data.profile.username} listens." />

<div class="flex flex-col gap-10">
  <PeriodPicker current={data.period} />
  {#if data.summary.plays === 0}
    <Empty>No plays to report on. <a class="link" href="?period=all">See all time</a></Empty>
  {:else}
    <dl class="grid grid-cols-2 gap-5 lg:grid-cols-5">
      {#each totals as total (total.key)}
        <div>
          <dt class="text-small text-smoke">{total.label}</dt>
          <dd class="text-title font-medium text-white tabular-nums">{total.value}</dd>
          {#if total.note}
            <dd class="text-caption text-smoke">{total.note}</dd>
          {/if}
          {#if data.previous}
            {#await data.previous then previous}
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
      <Block of={data.activity} height="h-56">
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

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="flex min-w-0 flex-col gap-3">
        <h2>Listening clock</h2>
        <Block of={data.hours} height="h-96">
          {#snippet children(hours)}
            <div class="card"><ListeningClock {hours} class="mx-auto max-w-sm" /></div>
          {/snippet}
        </Block>
      </section>
      <section class="flex min-w-0 flex-col gap-3">
        <h2>Weekdays</h2>
        <Block of={data.weekdays} height="h-96">
          {#snippet children(days)}
            <div class="card">
              <Bars
                name="Plays by weekday"
                points={days.map((value, i) => ({ label: weekdays[i]!, value }))}
              />
            </div>
          {/snippet}
        </Block>
      </section>
    </div>

    <section class="flex flex-col gap-3">
      <h2>The last year</h2>
      <Block of={data.year}>
        {#snippet children(days)}
          <div class="card"><Heatmap {days} /></div>
        {/snippet}
      </Block>
    </section>

    <div class="grid gap-5 lg:grid-cols-3">
      {#each lists as list (list.kind)}
        <section class="flex min-w-0 flex-col gap-3">
          <h2>{list.title}</h2>
          <Block of={list.of} height="h-96">
            {#snippet children(top)}
              <div class="card">
                <RankList items={ranked(list.kind, top.items)} />
                {#if top.items.length === 0}
                  <p class="text-small text-cloud">Not known yet.</p>
                {/if}
              </div>
            {/snippet}
          </Block>
        </section>
      {/each}
    </div>
  {/if}
</div>
