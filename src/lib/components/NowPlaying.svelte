<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { colorOf } from "#lib/picture.ts";
  import type { NowPlaying } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";
  import Visualizer from "./Visualizer.svelte";

  type Props = { username: string; initial: NowPlaying | null; class?: string };
  let { username, initial, class: extra }: Props = $props();

  // What the page was loaded with, until the stream says otherwise.
  let current = $derived(initial);
  const art = $derived(
    current && {
      kind: current.album ? ("albums" as const) : ("artists" as const),
      id: current.album?.id ?? current.artist.id,
    },
  );
  const picture = $derived(
    current?.cover?.replace(/^\/v1/, "") ?? (art && `/art/${art.kind}/${art.id}?size=small`),
  );

  // Of the cover. The last one stays until the next is known, and without one the accent shows.
  let color = $state<string | null>(null);
  $effect(() => {
    if (!picture) return;
    let stale = false;
    const show = (next: string | null) => {
      if (!stale) color = next;
    };
    // The placeholder for a missing cover is a drawing, which has no colour to give.
    colorOf(picture).then(show, () => show(null));
    return () => {
      stale = true;
    };
  });

  $effect(() => {
    const url = `/api/now-playing/${encodeURIComponent(username)}`;
    // The start of what was last seen. A new one means a play may have been counted.
    let seen: number | null | undefined;
    let source: EventSource | null = null;

    function open() {
      if (source || document.hidden) return;
      source = new EventSource(url);
      source.addEventListener("now_playing", (event) => {
        const next = JSON.parse((event as MessageEvent<string>).data) as NowPlaying | null;
        current = next;
        const started = next?.started_at ?? null;
        if (seen !== undefined && seen !== started) void refreshAll();
        seen = started;
      });
    }
    function visibility() {
      if (!document.hidden) return open();
      source?.close();
      source = null;
    }

    open();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      source?.close();
    };
  });
</script>

<!-- Without a box of its own it leaves no gap while nothing plays. -->
<div aria-live="polite" class="contents">
  {#if current && art}
    <div
      class={["ambient flex items-center gap-4 rounded-xl p-4", extra]}
      style:--ambient={color}
      data-testid="now-playing"
    >
      <div class="ambient-light" aria-hidden="true"></div>
      <Visualizer />
      <Art kind={art.kind} id={art.id} cover={current.cover} size={56} eager />
      <div class="min-w-0 flex-1">
        <p class="truncate text-caption font-medium text-white">
          Listening now{current.client ? ` with ${current.client}` : ""}
        </p>
        <p class="truncate font-medium text-white">
          <a class="quiet-link" href="/track/{current.track.id}">{current.track.title}</a>
        </p>
        <p class="truncate text-small text-white">
          <a class="quiet-link" href="/artist/{current.artist.id}">{current.artist.name}</a>
        </p>
      </div>
    </div>
  {/if}
</div>
