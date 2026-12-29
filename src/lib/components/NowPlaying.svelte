<script lang="ts">
  import { untrack } from "svelte";
  import { refreshAll } from "$app/navigation";
  import type { NowPlaying, Profile } from "#lib/server/femme/schemas.ts";
  import NowPlayingCard from "./NowPlayingCard.svelte";

  type Props = {
    profile: Pick<Profile, "username" | "now_playing" | "last_played" | "accent_color" | "widget">;
    /** Told what shows, now and whenever that changes. */
    onshow?: (play: NowPlaying | null) => void;
    class?: string;
  };
  let { profile, onshow, class: extra }: Props = $props();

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
  $effect(() => onshow?.(shown));

  $effect(() => {
    const url = `/api/now-playing/${encodeURIComponent(username)}`;
    // Two songs can start in one second, so the start alone does not tell them apart.
    const nameOf = (play: NowPlaying | null) => play && `${play.started_at} ${play.track.id}`;
    // What was last seen, at first by the server. Another one means a play may have been counted.
    let seen = untrack(() => nameOf(profile.now_playing));
    let source: EventSource | null = null;

    function open() {
      if (source || document.hidden) return;
      source = new EventSource(url);
      source.addEventListener("now_playing", (event) => {
        const next = JSON.parse((event as MessageEvent<string>).data) as NowPlaying | null;
        if (!next && current) stopped = current;
        current = next;
        const name = nameOf(next);
        if (seen !== name) void refreshAll();
        seen = name;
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
