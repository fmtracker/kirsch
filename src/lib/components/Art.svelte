<script lang="ts">
  // The widths femme serves. `small` really is that small, so it only suits tiny slots.
  const widths = { small: 56, medium: 250, large: 1000 };

  type Props = {
    /** A track shows the cover of its album, or else its artist. */
    kind: "albums" | "artists" | "tracks";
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
  const src = $derived(own ?? (base ? `${base}?size=medium` : null));
  const srcset = $derived(
    !own && base
      ? Object.entries(widths)
          .map(([name, width]) => `${base}?size=${name} ${width}w`)
          .join(", ")
      : undefined,
  );
  // A lazy image can be measured where it lands; the length is for browsers that cannot.
  const sizes = $derived(eager ? `${size}px` : `auto, ${size}px`);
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
      sizes={srcset ? sizes : undefined}
      {alt}
      width={size}
      height={size}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      class="h-full w-full object-cover"
    />
  {/if}
</span>
