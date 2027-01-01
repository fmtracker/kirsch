<script lang="ts">
  import { Spring } from "svelte/motion";
  import { reducedMotion } from "#lib/aids.svelte.ts";
  import { tip } from "#lib/tip.ts";
  import Art from "./Art.svelte";

  let { artists }: { artists: { id: number; name: string }[] } = $props();

  /**
   * Around the text in the middle. `wide` and `narrow` are the centre in percent, of a desktop and
   * of a phone, where only the ones that have it show. `near` goes from 0, far away, to 1.
   */
  const spots: { size: number; near: number; wide: [number, number]; narrow?: [number, number] }[] =
    [
      { size: 168, near: 1, wide: [7, 72], narrow: [90, 17] },
      { size: 148, near: 0.9, wide: [94, 47], narrow: [8, 85] },
      { size: 132, near: 0.8, wide: [7, 27], narrow: [15, 14] },
      { size: 124, near: 0.7, wide: [82, 80], narrow: [82, 88] },
      { size: 108, near: 0.6, wide: [79, 23], narrow: [43, 20] },
      { size: 92, near: 0.5, wide: [16, 51], narrow: [36, 91] },
      { size: 84, near: 0.4, wide: [23, 17], narrow: [66, 11] },
      { size: 84, near: 0.4, wide: [95, 82], narrow: [59, 83] },
      { size: 88, near: 0.45, wide: [64, 90] },
      { size: 76, near: 0.3, wide: [92, 17] },
      { size: 76, near: 0.3, wide: [20, 88] },
      { size: 72, near: 0.25, wide: [83, 53] },
      { size: 64, near: 0.2, wide: [62, 14] },
      { size: 64, near: 0.2, wide: [38, 91] },
    ];

  let scrollY = $state(0);
  // From -1 to 1 across the window.
  const pointer = new Spring({ x: 0, y: 0 }, { stiffness: 0.04, damping: 0.5 });
</script>

<svelte:window
  bind:scrollY
  onpointermove={(event) => {
    if (event.pointerType !== "mouse") return;
    pointer.target = {
      x: (event.clientX / innerWidth) * 2 - 1,
      y: (event.clientY / innerHeight) * 2 - 1,
    };
  }}
/>

<!--
  As wide as the window, and behind the site header. The parent must be `relative` and `isolate`, or
  it would lie over the links.
-->
<div
  class="pointer-events-none absolute -top-28 -bottom-16 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden mask-b-from-85% mask-b-to-100%"
  style:--scroll={reducedMotion.current ? 0 : scrollY}
  style:--pointer-x={reducedMotion.current ? 0 : pointer.current.x}
  style:--pointer-y={reducedMotion.current ? 0 : pointer.current.y}
>
  <div class="glow"></div>
  {#each artists.slice(0, spots.length) as { id, name }, index (id)}
    {const spot = $derived(spots[index]!)}
    <a
      href="/artist/{id}"
      class={["bubble", !spot.narrow && "max-lg:hidden"]}
      style:--size={spot.size}
      style:--near={spot.near}
      style:--index={index}
      style:--wide-x="{spot.wide[0]}%"
      style:--wide-y="{spot.wide[1]}%"
      style:--narrow-x="{spot.narrow?.[0]}%"
      style:--narrow-y="{spot.narrow?.[1]}%"
      {@attach tip(name)}
    >
      <!-- One size for all: a sharp screen would fetch the 1000px picture for the largest. -->
      <Art kind="artists" {id} size={120} alt={name} fluid eager class="shadow-raised" />
    </a>
  {/each}
</div>

<style>
  .glow {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      50% 45% at 50% 50%,
      color-mix(in oklab, var(--color-accent) 20%, transparent),
      transparent
    );
  }
  .bubble {
    position: absolute;
    left: var(--narrow-x);
    top: var(--narrow-y);
    width: clamp(var(--size) * 0.6px, var(--size) / 14.4 * 1vw, var(--size) * 1.2px);
    border-radius: 50%;
    pointer-events: auto;
    translate: -50% -50%;
    opacity: calc(0.5 + 0.5 * var(--near));
    filter: blur(calc((1 - var(--near)) * 2.5px));
  }
  .bubble:hover,
  .bubble:focus-visible {
    z-index: 1;
    opacity: 1;
    filter: none;
  }
  @media (width >= 1024px) {
    .bubble {
      left: var(--wide-x);
      top: var(--wide-y);
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .bubble {
      /* What is near passes faster than the page, and what is far lags behind it. */
      translate: calc(-50% - var(--pointer-x) * var(--near) * 28px)
        calc(
          -50% - var(--pointer-y) * var(--near) * 28px + var(--scroll) *
            (0.3 - 0.65 * var(--near)) * 1px
        );
      animation:
        appear 900ms cubic-bezier(0.2, 1.3, 0.4, 1) calc(var(--index) * 60ms) backwards,
        float calc(5s + var(--near) * 3s) ease-in-out calc(var(--index) * -1.7s) infinite alternate;
      transition:
        opacity 200ms,
        filter 200ms,
        scale 200ms;
    }
    .bubble:hover,
    .bubble:focus-visible {
      scale: 1.1;
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
      scale: 0.4;
    }
  }
  @keyframes float {
    from {
      transform: translateY(-9px);
    }
    to {
      transform: translateY(9px);
    }
  }
</style>
