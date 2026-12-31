<script lang="ts">
  import { ownImage } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";

  /** What someone chose to stand behind their whole profile, as femme names it. */
  let { image, blur }: { image: string; blur: boolean } = $props();
</script>

<!-- As high as a phone's window without its bars, or the picture would jump when they hide. -->
<div class="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh" aria-hidden="true">
  <img {@attach still()} src={ownImage(image)} alt="" class="size-full object-cover" />
  <!-- Under all that is written, the header and the footer too. Even on a white picture grey text can be read on it. -->
  <div
    class={[
      "absolute inset-y-0 left-1/2 w-full max-w-[1248px] -translate-x-1/2 bg-void/85",
      blur && "backdrop-blur-xl",
    ]}
  ></div>
</div>
