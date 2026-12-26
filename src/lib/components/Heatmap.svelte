<script lang="ts">
  import { bucketLabel, plural } from "#lib/format.ts";

  /** One entry a day with no gaps, oldest first. */
  let { days }: { days: { bucket: string; plays: number }[] } = $props();

  const shades = [
    "fill-graphite",
    "fill-accent opacity-30",
    "fill-accent opacity-50",
    "fill-accent opacity-75",
    "fill-accent",
  ];
  const most = $derived(Math.max(1, ...days.map((day) => day.plays)));
  // Rows are Monday to Sunday.
  const offset = $derived(
    days[0] ? (new Date(`${days[0].bucket}T00:00:00Z`).getUTCDay() + 6) % 7 : 0,
  );
  const weeks = $derived(Math.ceil((offset + days.length) / 7));
  const active = $derived(days.filter((day) => day.plays > 0).length);
  const total = $derived(days.reduce((sum, day) => sum + day.plays, 0));
</script>

<div class="overflow-x-auto" dir="rtl">
  <svg
    viewBox="0 0 {weeks * 13 - 3} 88"
    class="block w-full min-w-[640px]"
    role="img"
    aria-label="{plural(total, 'play')} on {plural(active, 'day')} of the last {days.length}"
  >
    {#each days as day, index (day.bucket)}
      {const cell = $derived(offset + index)}
      <rect
        x={Math.floor(cell / 7) * 13}
        y={(cell % 7) * 13}
        width="10"
        height="10"
        rx="2"
        class={shades[day.plays === 0 ? 0 : Math.ceil((day.plays / most) * 4)]}
      >
        <title>{bucketLabel(day.bucket, "day")}: {plural(day.plays, "play")}</title>
      </rect>
    {/each}
  </svg>
</div>
