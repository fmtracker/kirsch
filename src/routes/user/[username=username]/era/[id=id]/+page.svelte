<script lang="ts">
  import Back from "phosphor-svelte/lib/ArrowLeftIcon";
  import Forward from "phosphor-svelte/lib/ArrowRightIcon";
  import Play from "phosphor-svelte/lib/PlayIcon";
  import Music from "phosphor-svelte/lib/MusicNotesIcon";
  import Disc from "phosphor-svelte/lib/VinylRecordIcon";
  import Microphone from "phosphor-svelte/lib/MicrophoneStageIcon";
  import { livingStyle } from "#lib/accent.ts";
  import ArtGrid from "#lib/components/ArtGrid.svelte";
  import Block from "#lib/components/Block.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Title from "#lib/components/Title.svelte";
  import { daysOf, picturesOf } from "#lib/eras.ts";
  import { colorFrom } from "#lib/living.svelte.ts";
  import { nameOf } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const era = $derived(data.era);
  const name = $derived(nameOf(data.profile));
  const base = $derived(`/user/${data.profile.username}`);
  const pictures = $derived(picturesOf(era));
  const found = colorFrom(() => (era.color ? [] : pictures));
</script>

<Head title="{era.title} · {name}" description="What {name} listened to. {daysOf(era)}." />

<div
  class="living sections"
  style={livingStyle(era.color ?? found.current ?? data.profile.accent_color ?? data.site.accent)}
>
  <div class="flex flex-col gap-5">
    <div
      class="relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-xl bg-carbon p-5 sm:min-h-72 sm:p-8"
    >
      <div class="absolute inset-0 -z-20 flex" aria-hidden="true">
        {#each pictures as src (src)}
          <img {@attach still()} {src} alt="" class="h-full min-w-0 flex-1 object-cover" />
        {/each}
      </div>
      <!-- Dark enough for the text on any picture. -->
      <div
        class="absolute inset-0 -z-10 bg-linear-to-t from-void/90 via-void/60 to-void/10"
        aria-hidden="true"
      ></div>
      <h2 class="text-title wrap-anywhere">{era.title}</h2>
      <p class="text-silver">{daysOf(era)}</p>
    </div>
    {#if era.note}
      <p class="max-w-prose wrap-anywhere whitespace-pre-line" dir="auto">{era.note}</p>
    {/if}
  </div>

  {#if data.summary.plays === 0}
    <Empty>No plays in these days.</Empty>
  {:else}
    <dl class="grid grid-cols-2 gap-5 sm:grid-cols-4">
      <Stat label="Plays" icon={Play} value={data.summary.plays} />
      <Stat label="Artists" icon={Microphone} value={data.summary.artists} />
      <Stat label="Albums" icon={Disc} value={data.summary.albums} />
      <Stat label="Tracks" icon={Music} value={data.summary.tracks} />
    </dl>
    <section class="flex flex-col gap-3">
      <Title icon={Microphone}>Top artists</Title>
      <Block of={data.artists} height="h-80 lg:h-[494px]">
        {#snippet children(top)}<ArtGrid items={ranked("artists", top.items)} />{/snippet}
      </Block>
    </section>
    <section class="flex flex-col gap-3">
      <Title icon={Disc}>Top albums</Title>
      <Block of={data.albums} height="h-80 lg:h-[494px]">
        {#snippet children(top)}<ArtGrid items={ranked("albums", top.items)} />{/snippet}
      </Block>
    </section>
    <section class="flex flex-col gap-3">
      <Title icon={Music}>Top tracks</Title>
      <Block of={data.tracks}>
        {#snippet children(top)}
          <div class="card"><RankList items={ranked("tracks", top.items)} /></div>
        {/snippet}
      </Block>
    </section>
  {/if}

  {#if data.earlier || data.later}
    <nav class="flex flex-wrap justify-between gap-5" aria-label="Eras">
      {#if data.earlier}
        <a class="link inline-flex min-w-0 items-center gap-2" href="{base}/era/{data.earlier.id}">
          <Back size={18} aria-hidden="true" />
          <span class="truncate"><span class="sr-only">Before:</span>{data.earlier.title}</span>
        </a>
      {/if}
      {#if data.later}
        <a
          class="link ml-auto inline-flex min-w-0 items-center gap-2"
          href="{base}/era/{data.later.id}"
        >
          <span class="truncate"><span class="sr-only">After:</span>{data.later.title}</span>
          <Forward size={18} aria-hidden="true" />
        </a>
      {/if}
    </nav>
  {/if}
</div>
