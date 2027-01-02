<script lang="ts">
  import Link from "phosphor-svelte/lib/LinkIcon";

  /** Decoration: the name always stands next to it. */
  type Props = { of: string; size: number };
  let { of, size }: Props = $props();

  /** Those in `static/brands`. A service that femme knows before this site does has a link instead. */
  const logos = ["applemusic", "lastfm", "listenbrainz", "spotify"];
</script>

{#if logos.includes(of)}
  <img src="/brands/{of}.svg" alt="" width={size} height={size} class="shrink-0" />
{:else}
  <Link {size} weight="fill" class="shrink-0" aria-hidden="true" />
{/if}
