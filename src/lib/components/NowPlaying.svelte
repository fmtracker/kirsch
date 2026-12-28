<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import type { NowPlaying, Profile } from "#lib/server/femme/schemas.ts";
  import NowPlayingCard from "./NowPlayingCard.svelte";

  type Props = {
    profile: Pick<Profile, "username" | "now_playing" | "last_played" | "accent_color" | "widget">;
    class?: string;
  };
  let { profile, class: extra }: Props = $props();

  const username = $derived(profile.username);
  // What the page was loaded with, until the stream says otherwise.
  let current = $derived(profile.now_playing);
  // What stopped while the page was open, which may not have counted as a play.
  let stopped = $state<NowPlaying | null>(null);
  const last = $derived(
    profile.last_played && stopped && stopped.started_at > profile.last_played.started_at
      ? stopped
      : profile.last_played,
  );
  const shown = $derived(current ?? last);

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
        if (!next && current) stopped = current;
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
  {#if shown}
    <NowPlayingCard
      play={shown}
      playing={current !== null}
      widget={profile.widget}
      accent={profile.accent_color}
      class={extra}
    />
  {/if}
</div>
