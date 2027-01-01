<script lang="ts">
  import GoogleLogo from "phosphor-svelte/lib/GoogleLogoIcon";
  import { choices, type Theme } from "#lib/theme.ts";

  /** Draws what an option of a theme looks like, and morphs to another. Its name stands beside it. */
  let { part, value }: { part: keyof Theme; value: string } = $props();

  // Nine strokes each, as a browser only morphs between paths of the same commands.
  const dots =
    "M6.5 6.5l0 0M10 6.5l0 0M13.5 6.5l0 0M6.5 10l0 0M10 10l0 0M13.5 10l0 0M6.5 13.5l0 0M10 13.5l0 0M13.5 13.5l0 0";
  const textures: Record<string, { d: string; width: number }> = {
    none: { d: dots, width: 0 },
    dots: { d: dots, width: 2 },
    // Three dots of a diagonal become one line.
    lines: {
      d: "M5 9l4 -4M5 9l4 -4M5 15l10 -10M5 9l4 -4M5 15l10 -10M11 15l4 -4M5 15l10 -10M11 15l4 -4M11 15l4 -4",
      width: 1,
    },
    grain: {
      d: "M5.6 5.9l0 0M9.3 5.2l0 0M14.4 6.3l0 0M7.2 9.1l0 0M11.3 8.4l0 0M14.1 10.7l0 0M5.4 12.6l0 0M9.2 12.3l0 0M12.3 14.5l0 0",
      width: 1.2,
    },
  };
</script>

<svg
  viewBox="0 0 20 20"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  class="size-5 shrink-0 **:transition-[d,rx,y,width,stroke-width,fill-opacity,opacity] **:duration-300 motion-reduce:**:transition-none"
  aria-hidden="true"
>
  {#if part === "font"}
    <!-- Letters of two fonts have no shape between them, so one fades into the other. -->
    {#each choices.font.options as font (font.value)}
      <text
        x="10"
        y="15"
        text-anchor="middle"
        font-size="14"
        fill="currentColor"
        stroke="none"
        class="themed"
        data-font={font.value}
        opacity={font.value === value ? 1 : 0}
      >
        Aa
      </text>
    {/each}
    <GoogleLogo size={20} stroke="none" opacity={value === "google" ? 1 : 0} />
  {:else if part === "corners"}
    <!-- Runs out of the picture, so that only one corner of it is seen. -->
    <rect
      x="4"
      y="4"
      width="40"
      height="40"
      rx={value === "square" ? 0 : value === "round" ? 13 : 5}
    />
  {:else if part === "texture"}
    <rect x="2" y="2" width="16" height="16" rx="3" />
    <path d={textures[value]?.d} stroke-width={textures[value]?.width} />
  {:else}
    <circle
      cx="13"
      cy="7"
      r="5"
      fill="currentColor"
      fill-opacity={value === "glass" ? 0.5 : 0}
      stroke="none"
    />
    <rect
      x="2"
      y={value === "glass" ? 8 : 5}
      width={value === "glass" ? 13 : 16}
      height="10"
      rx="2"
      fill="currentColor"
      fill-opacity={value === "standard" ? 1 : value === "glass" ? 0.3 : 0}
    />
  {/if}
</svg>
