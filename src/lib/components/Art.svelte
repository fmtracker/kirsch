<script lang="ts" module>
  // The widths femme serves. `small` really is that small, so it only suits tiny slots.
  const widths = { small: 56, medium: 250, large: 1000 };

  type Picture = {
    /** A track shows the cover of its album, or else its artist. */
    kind: "albums" | "artists" | "tracks";
    id: number | null | undefined;
    /** Pixels on screen; the picture is square. */
    size: number;
    /** A user's own cover, as femme names it. It wins over the public one. */
    cover?: string | null | undefined;
    eager?: boolean;
  };

  /** What the browser chooses from. */
  function sourcesOf({ kind, id, size, cover, eager }: Picture) {
    const own = cover ? cover.replace(/^\/v1/, "") : null;
    const base = id == null ? null : `/art/${kind}/${id}`;
    const srcset =
      !own && base
        ? Object.entries(widths)
            .map(([name, width]) => `${base}?size=${name} ${width}w`)
            .join(", ")
        : undefined;
    return {
      src: own ?? (base ? `${base}?size=medium` : null),
      srcset,
      // A lazy image can be measured where it lands; the length is for browsers that cannot.
      sizes: srcset ? (eager ? `${size}px` : `auto, ${size}px`) : undefined,
    };
  }

  /** Waits until the browser has the very picture an eager one of these will show, or cannot get it. */
  export async function loaded(picture: Omit<Picture, "eager">): Promise<void> {
    const { src, srcset, sizes } = sourcesOf({ ...picture, eager: true });
    if (!src) return;
    const image = new Image();
    if (sizes) image.sizes = sizes;
    if (srcset) image.srcset = srcset;
    image.src = src;
    await image.decode().catch(() => {});
  }
</script>

<script lang="ts">
  type Props = Picture & {
    alt?: string;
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

  const { src, srcset, sizes } = $derived(sourcesOf({ kind, id, size, cover, eager }));
</script>

<span
  class={[
    "inline-block aspect-square shrink-0 overflow-hidden bg-graphite outline -outline-offset-1 outline-white/20",
    kind === "artists" ? "rounded-full" : size > 56 ? "rounded-xl" : "rounded-lg",
    extra,
  ]}
  style:width={fluid ? "100%" : `${size}px`}
>
  {#if src}
    <img
      {src}
      {srcset}
      {sizes}
      {alt}
      width={size}
      height={size}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      class="h-full w-full object-cover"
    />
  {/if}
</span>
