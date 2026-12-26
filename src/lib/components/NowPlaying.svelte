<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import type { NowPlaying } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";

  type Props = { username: string; initial: NowPlaying | null };
  let { username, initial }: Props = $props();

  // What the page was loaded with, until the stream says otherwise.
  let current = $derived(initial);
  const art = $derived(
    current && {
      kind: current.album ? ("albums" as const) : ("artists" as const),
      id: current.album?.id ?? current.artist.id,
    },
  );
  // Blurred away, so the middle size is plenty.
  const backdrop = $derived(
    current?.cover?.replace(/^\/v1/, "") ?? (art && `/art/${art.kind}/${art.id}?size=medium`),
  );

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
    <div class="relative isolate flex items-center gap-4 overflow-hidden rounded-xl bg-slate p-4">
      <!-- Dimmed so that the text on it stays readable over a white cover. -->
      <div class="absolute inset-0 -z-10 mask-r-from-0% mask-r-to-100%" aria-hidden="true">
        <img
          src={backdrop}
          alt=""
          class="h-full w-full scale-125 object-cover blur-2xl brightness-45 saturate-150"
        />
      </div>
      <Art kind={art.kind} id={art.id} cover={current.cover} size={56} eager />
      <div class="min-w-0 flex-1">
        <p class="flex items-center gap-2 text-caption font-medium text-white">
          <span class="meter flex h-3 items-end gap-0.5" aria-hidden="true">
            <span class="h-full w-0.5 bg-accent"></span>
            <span class="h-2/3 w-0.5 bg-accent"></span>
            <span class="h-1/2 w-0.5 bg-accent"></span>
          </span>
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
