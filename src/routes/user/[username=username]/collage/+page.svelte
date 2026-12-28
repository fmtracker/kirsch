<script lang="ts">
  import Title from "#lib/components/Title.svelte";
  import Photo from "@tabler/icons-svelte-runes/icons/photo";
  import { drawCollage, sideOf } from "#lib/collage.ts";
  import Drawing from "#lib/components/Drawing.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import { periodNames } from "#lib/period.ts";

  let { data } = $props();

  const name = $derived(data.profile.username);
  const title = $derived(
    data.period === "all"
      ? `${name}'s top albums of all time`
      : `${name}'s top albums, last ${periodNames[data.period].toLowerCase()}`,
  );
  const alt = $derived(
    `${title}: ${data.albums
      .slice(0, sideOf(data.albums.length) ** 2)
      .map((album) => `${album.name} by ${album.artist}`)
      .join(", ")}`,
  );
</script>

<Head title="{name}: album collage" description="The albums {name} plays most, as one picture." />

<div class="flex flex-col gap-5">
  <Title icon={Photo}>Album collage</Title>
  <PeriodPicker current={data.period} />
  {#if data.albums.length === 0}
    <Empty>No albums played here. <a class="link" href="?period=all">See all time</a></Empty>
  {:else}
    <Drawing
      draw={() => drawCollage(data.albums, title, data.site.address)}
      file="{name}-albums-{data.period}.png"
      {title}
      {alt}
      class="aspect-[9/10]"
    />
  {/if}
</div>
