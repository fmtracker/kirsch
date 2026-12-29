<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { ownImage } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";

  type Props =
    | { kind: "albums" | "artists" | "tracks"; id: number }
    /** An image a user sent, as femme names it. */
    | { image: string }
    /** Addresses of covers, side by side. New ones fade in over the last. */
    | { covers: string[] };

  let props: Props = $props();

  const sources = $derived(
    "covers" in props
      ? props.covers
      : ["image" in props ? ownImage(props.image) : `/art/${props.kind}/${props.id}?size=small`],
  );
  const duration = $derived("covers" in props && !prefersReducedMotion.current ? 1200 : 0);
</script>

<!--
  The page's picture, blurred. The parent must be `relative`. It is as wide as the window, reaches
  behind the site header and past the parent's end, and is dimmed for the text on it.
-->
<div
  class="pointer-events-none absolute -top-28 -bottom-16 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden mask-b-from-30% mask-b-to-100%"
  aria-hidden="true"
>
  {#key sources.join()}
    <div
      class="absolute inset-0 flex scale-125 opacity-30 blur-3xl saturate-150"
      transition:fade={{ duration }}
    >
      {#each sources as src (src)}
        <!-- Blurring each frame of a moving banner would keep the computer busy. -->
        <img
          {@attach "image" in props && still(true)}
          {src}
          alt=""
          class="h-full min-w-0 flex-1 object-cover"
        />
      {/each}
    </div>
  {/key}
</div>
