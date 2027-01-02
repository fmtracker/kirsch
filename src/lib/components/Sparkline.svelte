<script lang="ts">
  import { count } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";

  type Props = {
    /** Oldest first. The last value is still growing, so its part of the line is dashed. */
    plays: number[];
    bucket: "day" | "week" | "month";
    /** Fills its column. */
    wide?: boolean;
  };
  let { plays, bucket, wide = false }: Props = $props();

  const width = 120;
  const height = 32;
  const edge = 3;
  /** To the sides. What is wide is stretched, and there the dot may stand out. */
  const side = $derived(wide ? 0 : edge);

  const most = $derived(Math.max(1, ...plays));
  const points = $derived(
    plays.map((value, index) => {
      const x = side + (index / (plays.length - 1)) * (width - 2 * side);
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
    preserveAspectRatio="none"
    class={["wipe block", wide ? "mt-3 h-20 w-full overflow-visible" : "mt-1 max-w-full"]}
    {@attach playWhenSeen}
    role="img"
    aria-label="Plays by {bucket}: {count(most)} at most, {count(
      plays.at(-1) ?? 0,
    )} so far this {bucket}"
  >
    <path
      d="M{side} {height}L{path(points)}L{width - side} {height}Z"
      class="fill-accent"
      opacity="0.15"
    />
    <!-- Strokes keep their shape when the drawing is stretched. So the dot is a line without length. -->
    <g
      class="fill-none stroke-accent *:[vector-effect:non-scaling-stroke]"
      stroke-width={wide ? 2 : 1.5}
      stroke-linejoin="round"
    >
      <path d="M{path(points.slice(0, -1))}" />
      <path d="M{path(points.slice(-2))}" stroke-dasharray={wide ? "4 4" : "2 2"} />
      <path
        d="M{last.x} {last.y}h0"
        class="stroke-white"
        stroke-width={wide ? 7 : 5}
        stroke-linecap="round"
      />
    </g>
  </svg>
{/if}
