<script lang="ts">
  type Props = {
    kind: "albums" | "artists";
    id: number | null | undefined;
    /** Pixels on screen; the picture is square. */
    size: number;
    alt?: string;
    /** A user's own cover, as femme names it. It wins over the public one. */
    cover?: string | null | undefined;
    eager?: boolean;
    /** Fills its column; `size` then only tells the browser which picture to fetch. */
    fluid?: boolean;
    class?: string;
  };

  let {
    kind,
    id,
    size,
    alt = "",
    cover,
    eager = false,
    fluid = false,
    class: extra,
  }: Props = $props();

  const own = $derived(cover ? cover.replace(/^\/v1/, "") : null);
  const base = $derived(id == null ? null : `/art/${kind}/${id}`);
  const src = $derived(own ?? (base ? `${base}?size=${size > 250 ? "medium" : "small"}` : null));
  const srcset = $derived(
    !own && base ? `${base}?size=small 250w, ${base}?size=medium 500w` : undefined,
  );
</script>

<span
  class={[
    "inline-block aspect-square shrink-0 overflow-hidden bg-graphite",
    kind === "artists" ? "rounded-full" : "rounded-xl",
    extra,
  ]}
  style:width={fluid ? "100%" : `${size}px`}
>
  {#if src}
    <img
      {src}
      {srcset}
      sizes={srcset ? `${size}px` : undefined}
      {alt}
      width={size}
      height={size}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      class="h-full w-full object-cover"
    />
  {/if}
</span>
