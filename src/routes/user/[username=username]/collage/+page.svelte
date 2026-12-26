<script lang="ts">
  import Title from "#lib/components/Title.svelte";
  import Photo from "@tabler/icons-svelte-runes/icons/photo";
  import Download from "@tabler/icons-svelte-runes/icons/download";
  import Share2 from "@tabler/icons-svelte-runes/icons/share-2";
  import { download } from "#lib/canvas.ts";
  import { drawCollage, sideOf } from "#lib/collage.ts";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import { periodNames } from "#lib/period.ts";

  let { data } = $props();

  const name = $derived(data.profile.username);
  const title = $derived(
    data.period === "all"
      ? `${name}'s top albums of all time`
      : `${name}'s top albums, last ${periodNames[data.period].toLowerCase()}`,
  );
  const file = $derived(`${name}-albums-${data.period}.png`);
  const alt = $derived(
    `${title}: ${data.albums
      .slice(0, sideOf(data.albums.length) ** 2)
      .map((album) => `${album.name} by ${album.artist}`)
      .join(", ")}`,
  );

  let drawn = $state.raw<{ blob: Blob; url: string } | null>(null);
  let failed = $state(false);
  const shareable = $derived(
    drawn !== null &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [new File([drawn.blob], file, { type: "image/png" })] }),
  );

  $effect(() => {
    if (data.albums.length === 0) return;
    // Another period may be asked for while this one is still drawn.
    let current = true;
    let url: string | undefined;
    failed = false;
    drawCollage(data.albums, title).then(
      (blob) => {
        if (!current) return;
        url = URL.createObjectURL(blob);
        drawn = { blob, url };
      },
      (error: unknown) => {
        console.error(error);
        if (current) failed = true;
      },
    );
    return () => {
      current = false;
      drawn = null;
      if (url) URL.revokeObjectURL(url);
    };
  });

  async function share() {
    if (!drawn) return;
    const files = [new File([drawn.blob], file, { type: "image/png" })];
    // Closing the share sheet is no failure.
    await navigator.share({ files, title }).catch(() => {});
  }
</script>

<Head title="{name}: album collage" description="The albums {name} plays most, as one picture." />

<div class="flex flex-col gap-5">
  <Title icon={Photo}>Album collage</Title>
  <PeriodPicker current={data.period} />
  {#if data.albums.length === 0}
    <Empty>No albums played here. <a class="link" href="?period=all">See all time</a></Empty>
  {:else}
    <div class="aspect-[9/10] w-full max-w-xl overflow-hidden rounded-xl bg-obsidian">
      {#if drawn}
        <img src={drawn.url} {alt} class="h-full w-full" />
      {:else if !failed}
        <span class="sr-only" role="status">Making the picture</span>
      {/if}
    </div>
    {#if failed}
      <Notice tone="error">The picture could not be made. Reload to try again.</Notice>
    {/if}
    <div class="flex gap-3">
      <Button
        variant="primary"
        disabled={!drawn}
        onclick={() => drawn && download(drawn.blob, file)}
      >
        <Download size={18} aria-hidden="true" /> Download
      </Button>
      {#if shareable}
        <Button onclick={share}><Share2 size={18} aria-hidden="true" /> Share</Button>
      {/if}
    </div>
  {/if}
</div>
