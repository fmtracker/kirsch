<script lang="ts">
  import { page } from "$app/state";

  type Props = { title: string; description: string; image?: string | undefined };
  let { title, description, image }: Props = $props();

  const full = $derived(`${title} · fmtracker`);
</script>

<svelte:head>
  <title>{full}</title>
  <meta name="description" content={description} />
  <meta property="og:title" content={full} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={page.url.href} />
  <meta property="og:site_name" content="fmtracker" />
  <meta property="og:type" content="website" />
  {#if image}
    <meta property="og:image" content={new URL(image, page.url.origin).href} />
  {/if}
</svelte:head>
