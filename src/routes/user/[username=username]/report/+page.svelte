<script lang="ts">
  import CalendarEvent from "@tabler/icons-svelte-runes/icons/calendar-event";
  import MapPin from "@tabler/icons-svelte-runes/icons/map-pin";
  import Tags from "@tabler/icons-svelte-runes/icons/tags";
  import CalendarStats from "@tabler/icons-svelte-runes/icons/calendar-stats";
  import CalendarWeek from "@tabler/icons-svelte-runes/icons/calendar-week";
  import Clock from "@tabler/icons-svelte-runes/icons/clock";
  import TrendingUp from "@tabler/icons-svelte-runes/icons/trending-up";
  import ChartLine from "@tabler/icons-svelte-runes/icons/chart-line";
  import World from "@tabler/icons-svelte-runes/icons/world";
  import Title from "#lib/components/Title.svelte";
  import ChartBar from "@tabler/icons-svelte-runes/icons/chart-bar";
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
  import Stat from "#lib/components/Stat.svelte";
  import WorldMap from "#lib/components/WorldMap.svelte";
  import { bucketLabel, listeningTime } from "#lib/format.ts";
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
    { key: "plays" as const, label: "Plays", value: data.summary.plays },
    { key: "listening_ms" as const, label: "Listening time", ...time },
    { key: "artists" as const, label: "Artists", value: data.summary.artists },
    { key: "albums" as const, label: "Albums", value: data.summary.albums },
    { key: "tracks" as const, label: "Tracks", value: data.summary.tracks },
  ]);
  const pictured = $derived({ overview: "summary", artists: "artists", when: "when" }[data.view]);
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
    {#if data.summary.plays > 0}
      <a
        class="link self-center text-small"
        href="/user/{data.profile.username}/report/image?of={pictured}&period={data.period}"
      >
        Make an image
      </a>
    {/if}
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
        <Stat {...total}>
          {#if part.previous}
            <div class="min-h-[1lh]">
              {#await part.previous then previous}
                {#if previous.value}
                  <Compared
                    now={data.summary[total.key]}
                    before={previous.value[total.key]}
                    {span}
                  />
                {/if}
              {/await}
            </div>
          {/if}
        </Stat>
      {/each}
    </dl>

    <section class="flex flex-col gap-3">
      <Title icon={ChartBar}>Plays over time</Title>
      <Block of={part.activity} height="h-[270px]">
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
      <Title icon={World}>Where the music comes from</Title>
      <Block of={part.countries} height="h-96 lg:h-[692px]">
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
          { icon: Tags, title: "Top genres", kind: "genres" as const, of: part.genres },
          { icon: MapPin, title: "Top countries", kind: "countries" as const, of: part.countries },
          { icon: CalendarEvent, title: "Release years", kind: "years" as const, of: part.years },
        ] as list (list.kind)
      }
        <section class="flex min-w-0 flex-col gap-3">
          <Title icon={list.icon}>{list.title}</Title>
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
      <Title icon={ChartLine}>Top artists, month by month</Title>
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
        <Title icon={TrendingUp}>Who rose and who fell</Title>
        <!-- `span` would name the new period over the old lists. -->
        {#key span}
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
        {/key}
      </section>
    {/if}
  {:else if data.when}
    {const part = $derived(data.when)}

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="flex min-w-0 flex-col gap-3">
        <Title icon={Clock}>Listening clock</Title>
        <Block of={part.hours} height="h-96">
          {#snippet children(hours)}
            <div class="card"><ListeningClock {hours} class="mx-auto max-w-sm" /></div>
          {/snippet}
        </Block>
      </section>
      <section class="flex min-w-0 flex-col gap-3">
        <Title icon={CalendarWeek}>Weekdays</Title>
        <Block of={part.weekdays} height="h-96">
          {#snippet children(days)}
            <div class="card flex-1"><Weekdays {days} /></div>
          {/snippet}
        </Block>
      </section>
    </div>

    <section class="flex flex-col gap-3">
      <Title icon={CalendarStats}>The last year</Title>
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
