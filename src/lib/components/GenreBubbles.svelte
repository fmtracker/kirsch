<script lang="ts">
  import Pause from "@tabler/icons-svelte-runes/icons/player-pause";
  import Play from "@tabler/icons-svelte-runes/icons/player-play";
  import { untrack } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { bubbles, Pack } from "#lib/bubbles.ts";
  import { count, plural } from "#lib/format.ts";
  import { palette } from "#lib/palette.ts";

  let { genres }: { genres: { id: number; name: string; plays: number }[] } = $props();

  let width = $state(0);
  let height = $state(0);
  let onScreen = $state(false);
  let paused = $state(false);
  const still = $derived(paused || prefersReducedMotion.current);
  const shown = $derived(width > 0 ? bubbles(genres, { width, height }) : []);
  const names = $derived(new Map(genres.map((genre) => [genre.id, genre.name])));

  const pack = new Pack();
  const elements: Record<number, HTMLElement | null> = {};

  // Sixty frames a second go straight to the elements, past Svelte.
  function draw() {
    for (const { id, x, y, radius, target } of pack.bodies) {
      const element = elements[id];
      if (!element) continue;
      element.style.transform = `translate(${x - target}px, ${y - target}px) scale(${radius / target})`;
    }
  }

  $effect(() => {
    pack.set(shown, { width, height });
    if (untrack(() => still)) pack.settle();
    draw();
  });

  $effect(() => {
    if (still || !onScreen) return;
    let last = performance.now();
    let behind = 0;
    let frame = requestAnimationFrame(function tick(now) {
      // A tab that slept does not catch up.
      behind = Math.min(behind + now - last, 50);
      last = now;
      for (; behind >= 1000 / 60; behind -= 1000 / 60) pack.step();
      draw();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  });

  function watch(element: HTMLElement) {
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1)!.isIntersecting;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }
</script>

<figure class="flex min-w-0 flex-col gap-3">
  <ul
    class="relative h-[680px] overflow-hidden rounded-xl bg-obsidian"
    aria-label="Genres by plays"
    bind:clientWidth={width}
    bind:clientHeight={height}
    {@attach watch}
  >
    {#each shown as bubble, index (bubble.id)}
      <li>
        <a
          bind:this={elements[bubble.id]}
          href="/genres/{bubble.id}"
          aria-label="{names.get(bubble.id)}, {plural(bubble.plays, 'play')}"
          class="absolute top-0 left-0 flex flex-col items-center justify-center rounded-full text-center leading-[1.15] font-semibold whitespace-nowrap text-void"
          style:width="{bubble.radius * 2}px"
          style:height="{bubble.radius * 2}px"
          style:background={palette[index % palette.length]}
          style:font-size="{bubble.fontSize}px"
          style:transform="scale(0)"
          onpointerenter={() => (pack.held = bubble.id)}
          onpointerleave={() => (pack.held = null)}
          onfocus={() => (pack.held = bubble.id)}
          onblur={() => (pack.held = null)}
        >
          {#each bubble.lines as line, at (at)}
            <span>{line}</span>
          {/each}
          <span class="font-medium tabular-nums">{count(bubble.plays)}</span>
        </a>
      </li>
    {/each}
  </ul>
  <figcaption class="flex min-h-11 items-center justify-between gap-3 text-small text-cloud">
    <span>
      {shown.length < genres.length
        ? `Your ${shown.length} most played genres, sized by plays.`
        : "Sized by plays."}
      A play counts once for each genre of its track.
    </span>
    {#if !prefersReducedMotion.current}
      <button
        type="button"
        aria-label={paused ? "Let the bubbles move" : "Stop the bubbles"}
        class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-graphite hover:text-white"
        onclick={() => (paused = !paused)}
      >
        {#if paused}
          <Play size={18} aria-hidden="true" />
        {:else}
          <Pause size={18} aria-hidden="true" />
        {/if}
      </button>
    {/if}
  </figcaption>
</figure>
