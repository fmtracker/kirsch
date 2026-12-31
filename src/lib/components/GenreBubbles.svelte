<script lang="ts">
  import Pause from "phosphor-svelte/lib/PauseIcon";
  import Play from "phosphor-svelte/lib/PlayIcon";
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

  /** One step of the pack, in milliseconds. */
  const step = 1000 / 60;
  /** Steps that are handed to the browser at once, and those after which it gets the next ones. */
  const ahead = 90;
  const again = 60;
  const running = new Map<number, Animation>();
  let placing = 0;
  /** When the pack was as it is, on the clock of the animations. */
  let since = 0;

  const place = ({ x, y, radius, target }: (typeof pack.bodies)[number]) =>
    `translate(${x - target}px, ${y - target}px) scale(${radius / target})`;

  /** Takes the pack to where the bubbles are on screen. */
  function follow() {
    const now = Number(document.timeline.currentTime);
    const passed = Math.max(0, Math.floor((now - since) / step));
    if (running.size > 0) pack.skip(Math.min(passed, ahead));
    // A tab that slept does not catch up.
    since = running.size === 0 || passed > ahead ? now : since + passed * step;
  }

  /**
   * The browser moves them on its own from here on: placing them in every frame took most of a core.
   * It gets `most` of them in a frame, so that a slow device has time for others in between.
   */
  function move(most = 15) {
    const { bodies } = pack;
    const places = pack.ahead(ahead).filter((_, at) => at % 3 === 0);
    const start = since;
    let done = 0;
    cancelAnimationFrame(placing);
    (function some() {
      const end = Math.min(bodies.length, done + most);
      for (; done < end; done++) {
        const { id } = bodies[done]!;
        const animation = elements[id]?.animate(
          { transform: places.map((all) => place(all[done]!)) },
          { duration: ahead * step, fill: "forwards" },
        );
        if (!animation) continue;
        animation.startTime = start;
        running.get(id)?.cancel();
        running.set(id, animation);
      }
      if (done < bodies.length) placing = requestAnimationFrame(some);
    })();
  }

  function rest() {
    cancelAnimationFrame(placing);
    for (const body of pack.bodies) elements[body.id]?.style.setProperty("transform", place(body));
    for (const animation of running.values()) animation.cancel();
    running.clear();
  }

  /** The bubble under the pointer or the focus, or none. */
  function hold(id: number | null) {
    follow();
    pack.held = id;
    if (running.size > 0) move();
  }

  $effect(() => {
    follow();
    pack.set(shown, { width, height });
    if (untrack(() => still)) {
      pack.settle();
      rest();
    } else if (untrack(() => onScreen)) move(Infinity);
  });

  $effect(() => {
    if (still || !onScreen) return;
    let timer: ReturnType<typeof setTimeout>;
    // Asks for a frame, which a hidden tab does not get.
    let frame = requestAnimationFrame(function next() {
      follow();
      move();
      timer = setTimeout(() => (frame = requestAnimationFrame(next)), again * step);
    });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      follow();
      rest();
    };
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
          onpointerenter={() => hold(bubble.id)}
          onpointerleave={() => hold(null)}
          onfocus={() => hold(bubble.id)}
          onblur={() => hold(null)}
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
        class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-button hover:bg-graphite hover:text-white"
        onclick={() => (paused = !paused)}
      >
        {#if paused}
          <Play weight="fill" size={18} aria-hidden="true" />
        {:else}
          <Pause weight="fill" size={18} aria-hidden="true" />
        {/if}
      </button>
    {/if}
  </figcaption>
</figure>
