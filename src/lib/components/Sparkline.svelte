<script lang="ts">
  import { count } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";

  type Props = {
    /** Oldest first. The last value is still growing, so its part of the line is dashed. */
    plays: number[];
    bucket: "day" | "week" | "month";
  };
  let { plays, bucket }: Props = $props();

  const width = 120;
  const height = 32;
  const edge = 3;

  const most = $derived(Math.max(1, ...plays));
  const points = $derived(
    plays.map((value, index) => {
      const x = edge + (index / (plays.length - 1)) * (width - 2 * edge);
      const y = height - edge - (value / most) * (height - 2 * edge);
      return { x: x.toFixed(1), y: y.toFixed(1) };
    }),
  );
  const path = (of: { x: string; y: string }[]) => of.map(({ x, y }) => `${x} ${y}`).join("L");
  const last = $derived(points.at(-1));
</script>

{#if plays.length > 2 && last}
  <svg
    viewBox="0 0 {width} {height}"
    {width}
    {height}
    class="wipe mt-1 block max-w-full"
    {@attach playWhenSeen}
    role="img"
    aria-label="Plays by {bucket}: {count(most)} at most, {count(
      plays.at(-1) ?? 0,
    )} so far this {bucket}"
  >
    <path
      d="M{edge} {height}L{path(points)}L{width - edge} {height}Z"
      class="fill-accent"
      opacity="0.15"
    />
    <g class="fill-none stroke-accent" stroke-width="1.5" stroke-linejoin="round">
      <path d="M{path(points.slice(0, -1))}" />
      <path d="M{path(points.slice(-2))}" stroke-dasharray="2 2" />
    </g>
    <circle cx={last.x} cy={last.y} r="2.5" class="fill-white" />
  </svg>
{/if}
