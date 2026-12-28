<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { fly } from "svelte/transition";
  import { colorOf } from "#lib/picture.ts";
  import type { NowPlaying, Widget } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";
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
  });
  const picture = $derived(
    play.cover?.replace(/^\/v1/, "") ?? `/art/${art.kind}/${art.id}?size=small`,
  );

  // Of the cover. The last one stays until the next is known, and without one the accent shows.
  let coverColor = $state<string | null>(null);
  const fromCover = $derived(widget.color === "cover");
  $effect(() => {
    if (!fromCover) return;
    let stale = false;
    const show = (next: string | null) => {
      if (!stale) coverColor = next;
    };
    // The placeholder for a missing cover is a drawing, which has no colour to give.
    colorOf(picture).then(show, () => show(null));
    return () => {
      stale = true;
    };
  });
  const color = $derived(
    fromCover ? coverColor : widget.color === "accent" ? accent : widget.color,
  );
</script>

<div
  class={["ambient flex items-center gap-4 rounded-xl p-4", !playing && "off", extra]}
  style:--ambient={color}
  data-testid="now-playing"
  transition:fly={{ y: 24, duration: prefersReducedMotion.current ? 0 : 400 }}
>
  {#if widget.background !== "none"}
    <div class={["ambient-light", widget.background]} aria-hidden="true"></div>
  {/if}
  {#if widget.visualizer !== "none"}<Visualizer kind={widget.visualizer} />{/if}
  {#if widget.cover}
    <Art kind={art.kind} id={art.id} cover={play.cover} size={56} eager />
  {/if}
  <div class="min-w-0 flex-1">
    <p class="truncate text-caption font-medium text-white">
      {playing ? "Listening now" : "Last played"}{widget.client && play.client
        ? ` with ${play.client}`
        : ""}
    </p>
    <p class="truncate font-medium text-white">
      <a class="quiet-link" href="/track/{play.track.id}">{play.track.title}</a>
    </p>
    <p class="truncate text-small text-white">
      <a class="quiet-link" href="/artist/{play.artist.id}">{play.artist.name}</a>
    </p>
  </div>
</div>
