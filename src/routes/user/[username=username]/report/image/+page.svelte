<script lang="ts">
  import Photo from "@tabler/icons-svelte-runes/icons/photo";
  import { page } from "$app/state";
  import Drawing from "#lib/components/Drawing.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Head from "#lib/components/Head.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import Title from "#lib/components/Title.svelte";
  import { plural } from "#lib/format.ts";
  import { withQuery } from "#lib/page.ts";
  import { nameOf } from "#lib/people.ts";
  import { type Card, drawReport, nameIn, parts, peakOf, spanOf } from "#lib/report-card.ts";

  let { data } = $props();

  const choices = [
    { of: "summary", name: "Summary" },
    { of: "artists", name: "Artists" },
    { of: "albums", name: "Albums" },
    { of: "tracks", name: "Tracks" },
    { of: "genres", name: "Genres" },
    { of: "countries", name: "Countries" },
    { of: "years", name: "Years" },
    { of: "when", name: "When" },
  ];
  const card = $derived(data.card);
  const name = $derived(nameOf(data.profile));
  const title = $derived(`${name}'s ${parts[card.part]}, ${spanOf(data.period)}`);

  /** What the picture says, or null when there is nothing to say. */
  function wordsOf(card: Card): string | null {
    if (card.part === "summary")
      return card.summary.plays === 0 ? null : plural(card.summary.plays, "play");
    if (card.part === "when")
      return card.hours.some((plays) => plays > 0) ? `most at ${peakOf(card.hours)}` : null;
    const { part, items } = card;
    return items.length === 0 ? null : items.map((item) => nameIn(part, item)).join(", ");
  }
  const words = $derived(wordsOf(card));
</script>

<Head title="{data.profile.username}: report image" description="{title}, as a picture." />

<div class="flex flex-col gap-5">
  <Title icon={Photo}>Report image</Title>
  <div class="flex flex-wrap gap-3">
    <Filter
      label="What it shows"
      options={choices.map(({ of, name }) => ({
        href: withQuery(page.url, { of }),
        name,
        current: of === card.part,
      }))}
    />
    <PeriodPicker current={data.period} />
  </div>
  {#if words === null}
    <Empty>
      Nothing to show here.
      <a class="link" href={withQuery(page.url, { period: "all" })}>See all time</a>
    </Empty>
  {:else}
    <Drawing
      draw={() =>
        drawReport(card, {
          name,
          period: data.period,
          accent: data.profile.accent_color ?? data.site.accent,
          address: data.site.address,
        })
      }
      file="{data.profile.username}-{card.part}-{data.period}.png"
      {title}
      alt="{title}: {words}"
      class="aspect-[4/5]"
    />
  {/if}
</div>
