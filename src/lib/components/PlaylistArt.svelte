<script lang="ts">
  import ListMusic from "phosphor-svelte/lib/PlaylistIcon";

  /** Decoration: the title always stands next to it. */
  type Props = { artists: number[]; class?: string };
  let { artists, class: extra }: Props = $props();

  // Two or three would leave a hole.
  const shown = $derived(artists.length >= 4 ? artists.slice(0, 4) : artists.slice(0, 1));
</script>

<span
  class={[
    "grid aspect-square shrink-0 overflow-hidden rounded-xl bg-graphite outline -outline-offset-1 outline-white/20",
    shown.length === 4 && "grid-cols-2",
    extra,
  ]}
  aria-hidden="true"
>
  {#each shown as id (id)}
    <img
      src="/art/artists/{id}?size=medium"
      alt=""
      loading="lazy"
      decoding="async"
      class="aspect-square h-full w-full object-cover"
    />
  {:else}
    <ListMusic class="size-1/3 place-self-center text-fog" />
  {/each}
</span>
