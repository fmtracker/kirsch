<script lang="ts">
  import { page } from "$app/state";

  type Props = { title: string; description: string; image?: string | undefined };
  let { title, description, image }: Props = $props();

  // Every page about someone has their picture; an error page may have nobody to show.
  const username = $derived(page.error ? undefined : page.params.username);
  const preview = $derived(
    username &&
      (page.params.span
        ? `/user/${username}/wrapped/${page.params.span}/preview.png`
        : `/user/${username}/preview.png`),
  );
  const picture = $derived(image ?? preview);
  const site = $derived(page.data.site.name);
  const full = $derived(`${title} · ${site}`);
</script>

<svelte:head>
  <title>{full}</title>
  <meta name="description" content={description} />
  <meta property="og:title" content={full} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={page.url.href} />
  <meta property="og:site_name" content={site} />
  <meta property="og:type" content="website" />
  {#if picture}
    <meta property="og:image" content={new URL(picture, page.url.origin).href} />
  {/if}
  {#if preview}
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
  {/if}
</svelte:head>
