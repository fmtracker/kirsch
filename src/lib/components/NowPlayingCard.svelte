<script lang="ts">
  import { untrack } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade, fly } from "svelte/transition";
  import { coverOf, firstColorOf } from "#lib/picture.ts";
  import type { NowPlaying, Widget } from "#lib/server/femme/schemas.ts";
  import Art, { loaded } from "./Art.svelte";
  import Visualizer from "./Visualizer.svelte";

  type Props = {
    play: NowPlaying;
    /** Without it the visualizer is off. */
    playing?: boolean;
    widget: Widget;
    /** The colour of the profile; null for the site's own. */
    accent: string | null;
    class?: string | undefined;
  };
  let { play, playing = true, widget, accent, class: extra }: Props = $props();

  const art = $derived({
    kind: play.album ? ("albums" as const) : ("artists" as const),
    id: play.album?.id ?? play.artist.id,
    cover: play.cover,
    size: 56,
  });
  const picture = $derived(coverOf(play));

  // The last cover stays until the next one is here, so that there is something to fade to.
  let shown = $state.raw(untrack(() => ({ art, picture })));
  $effect(() => {
    const next = { art, picture };
    if (untrack(() => shown.picture) === next.picture) return;
    let stale = false;
    const show = () => {
      if (!stale) shown = next;
    };
    void loaded(next.art).then(show);
    // Rather a cover that comes late than that of another song.
    const timer = setTimeout(show, 4000);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  });

  const calm = (duration: number, delay = 0) =>
    prefersReducedMotion.current ? { duration: 0 } : { duration, delay };

  // Of the cover. The last one stays until the next is known, and without one the accent shows.
  let cover = $state.raw<{ color: string; picture: string } | null>(null);
  const fromCover = $derived(widget.color === "cover");
  $effect(() => {
    if (!fromCover) return;
    let stale = false;
    const source = picture;
    const show = (color: string | null) => {
      if (!stale) cover = color === null ? null : { color, picture: source };
    };
    void firstColorOf([source]).then(show);
    return () => {
      stale = true;
    };
  });
  const color = $derived(
    fromCover ? (cover?.color ?? null) : widget.color === "accent" ? accent : widget.color,
  );
</script>

<div
  class={["ambient flex items-center gap-4 rounded-xl p-4", !playing && "off", extra]}
  style:--ambient={color}
  data-testid="now-playing"
  transition:fly={{ y: 24, duration: prefersReducedMotion.current ? 0 : 400 }}
>
  {#if widget.background !== "none"}
    {const light = $derived(fromCover ? cover?.picture : undefined)}
    <!-- The light of the next cover comes up over that of the last one. -->
    {#key light}
      <div
        class={["ambient-cover", widget.background]}
        style:--cover={light && `url("${light}")`}
        aria-hidden="true"
        transition:fade={{ duration: 1200 }}
      >
        <i></i><i></i><i></i>
      </div>
    {/key}
  {/if}
  {#if widget.visualizer !== "none"}<Visualizer kind={widget.visualizer} />{/if}
  {#if widget.cover}
    <span class="grid shrink-0">
      {#key shown.picture}
        <!-- The last cover lies under the next one until that has come in. -->
        <span class="col-start-1 row-start-1 flex" in:fade={calm(500)} out:fade={calm(300, 500)}>
          <Art {...shown.art} eager class="bg-transparent!" />
        </span>
      {/key}
    </span>
  {/if}
  <div class="min-w-0 flex-1">
    <p class="truncate text-caption font-medium text-white">
      {playing ? "Listening now" : "Last played"}{widget.client && play.client
        ? ` with ${play.client}`
        : ""}
    </p>
    <div class="grid grid-cols-1">
      {#key play.track.id}
        <!-- One goes before the other comes, as two texts in one place cannot be read. -->
        <div class="col-start-1 row-start-1 min-w-0" in:fade={calm(300, 200)} out:fade={calm(200)}>
          <p class="truncate font-medium text-white">
            <a class="quiet-link" href="/track/{play.track.id}">{play.track.title}</a>
          </p>
          <p class="truncate text-small text-white">
            <a class="quiet-link" href="/artist/{play.artist.id}">{play.artist.name}</a>
          </p>
        </div>
      {/key}
    </div>
  </div>
</div>
