<script lang="ts">
  type Props = {
    kind: "albums" | "artists";
    id: number;
    /** A user's own cover, as femme names it. It wins over the public one. */
    cover?: string | null | undefined;
  };

  let { kind, id, cover }: Props = $props();

  const src = $derived(cover ? cover.replace(/^\/v1/, "") : `/art/${kind}/${id}?size=small`);
</script>

<!--
  The page's picture, blurred. The parent must be `relative`. It is as wide as the window, reaches
  behind the site header and past the parent's end, and is dimmed for the text on it.
-->
<div
  class="pointer-events-none absolute -top-28 -bottom-16 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden mask-b-from-30% mask-b-to-100%"
  aria-hidden="true"
>
  <img {src} alt="" class="h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150" />
</div>
