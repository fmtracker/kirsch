<script lang="ts">
  import Download from "@tabler/icons-svelte-runes/icons/download";
  import Share2 from "@tabler/icons-svelte-runes/icons/share-2";
  import { download } from "#lib/canvas.ts";
  import Button from "./Button.svelte";
  import Notice from "./Notice.svelte";

  type Props = {
    /** Draws a PNG, again whenever what it reads changes. */
    draw: () => Promise<Blob>;
    file: string;
    title: string;
    alt: string;
    /** The shape of the picture, for its place while it is made. */
    class: string;
  };
  let { draw, file, title, alt, class: shape }: Props = $props();

  let drawn = $state.raw<{ blob: Blob; url: string } | null>(null);
  let failed = $state(false);
  const shareable = $derived(
    drawn !== null &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [new File([drawn.blob], file, { type: "image/png" })] }),
  );

  $effect(() => {
    // Another one may be asked for while this one is still drawn.
    let current = true;
    let url: string | undefined;
    failed = false;
    draw().then(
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

<div class={["w-full max-w-xl overflow-hidden rounded-xl bg-obsidian", shape]}>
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
  <Button variant="primary" disabled={!drawn} onclick={() => drawn && download(drawn.blob, file)}>
    <Download size={18} aria-hidden="true" /> Download
  </Button>
  {#if shareable}
    <Button onclick={share}><Share2 size={18} aria-hidden="true" /> Share</Button>
  {/if}
</div>
