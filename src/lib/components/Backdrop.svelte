<script lang="ts">
  import { ownImage } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";

  type Props =
    | { kind: "albums" | "artists" | "tracks"; id: number }
    /** An image a user sent, as femme names it. */
    | { image: string };

  let props: Props = $props();

  const src = $derived(
    "image" in props ? ownImage(props.image) : `/art/${props.kind}/${props.id}?size=small`,
  );
</script>

<!--
  The page's picture, blurred. The parent must be `relative`. It is as wide as the window, reaches
  behind the site header and past the parent's end, and is dimmed for the text on it.
-->
<div
  class="pointer-events-none absolute -top-28 -bottom-16 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden mask-b-from-30% mask-b-to-100%"
  aria-hidden="true"
>
  <!-- Blurring each frame of a moving banner would keep the computer busy. -->
  <img
    {@attach "image" in props && still(true)}
    {src}
    alt=""
    class="h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150"
  />
</div>
