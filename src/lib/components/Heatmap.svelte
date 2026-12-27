<script lang="ts">
  import { count, bucketLabel, dateFormat, listeningTime, plural } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";

  type Day = {
    bucket: string;
    plays: number;
    listening_ms?: number;
    unknown_duration_plays?: number;
  };
  type Props = {
    /** One entry a day with no gaps, oldest first. */
    days: Day[];
    /** Where a day leads, such as the plays of that date. */
    href?: (date: string) => string;
  };
  let { days, href }: Props = $props();

  const shades = [
    "fill-graphite",
    "fill-accent opacity-30",
    "fill-accent opacity-50",
    "fill-accent opacity-75",
    "fill-accent",
  ];
  const left = 30;
  const top = 18;

  let active = $state<number | null>(null);
  /** The one day that Tab reaches; arrows go on from it. */
  let stop = $state<number | null>(null);
  let frame: HTMLElement;
  let place = $state({ x: 0, y: 0, width: 0, below: false });
  let tipWidth = $state(0);
  const links: Record<number, HTMLElement | SVGElement | null> = {};

  const at = (day: Day) => new Date(`${day.bucket}T00:00:00Z`);
  const most = $derived(Math.max(1, ...days.map((day) => day.plays)));
  // Rows are Monday to Sunday.
  const offset = $derived(days[0] ? (at(days[0]).getUTCDay() + 6) % 7 : 0);
  const weeks = $derived(Math.ceil((offset + days.length) / 7));
  const busy = $derived(days.filter((day) => day.plays > 0).length);
  const total = $derived(days.reduce((sum, day) => sum + day.plays, 0));
  const average = $derived(busy === 0 ? 0 : total / busy);
  const best = $derived(total > 0 ? days.find((day) => day.plays === most) : undefined);
  const shown = $derived(active === null ? undefined : days[active]);
  const reachable = $derived(Math.min(stop ?? days.length - 1, days.length - 1));

  const months = $derived(
    days
      .flatMap((day, index) =>
        index === 0 || day.bucket.endsWith("-01")
          ? [
              {
                column: Math.floor((offset + index) / 7),
                name: dateFormat("UTC", { month: "short" }).format(at(day)),
              },
            ]
          : [],
      )
      // The first month may have too few weeks left for its name.
      .filter(({ column }, index, all) => (all[index + 1]?.column ?? weeks + 1) - column >= 3),
  );

  const label = (day: Day) =>
    `${dateFormat("UTC", { weekday: "long" }).format(at(day))}, ${bucketLabel(day.bucket, "day")}`;
  const plays = (day: Day) => (day.plays === 0 ? "No plays" : plural(day.plays, "play"));
  // Quarters of the days with plays, because one huge day would leave all others the same shade.
  const quarters = $derived.by(() => {
    const sorted = days.flatMap((day) => (day.plays > 0 ? [day.plays] : [])).sort((a, b) => a - b);
    return [0.25, 0.5, 0.75].map((part) => sorted[Math.floor(sorted.length * part)] ?? 0);
  });
  const shade = (day: Day) =>
    shades[day.plays === 0 ? 0 : 1 + quarters.filter((from) => day.plays >= from).length];

  function compared(day: Day) {
    if (day.plays === most) return "The most in a day this year";
    const times = day.plays / average;
    return `${times.toFixed(times < 0.1 ? 2 : 1)}× an average day with plays`;
  }

  function show(index: number, cell: Element) {
    const box = cell.getBoundingClientRect();
    const around = frame.getBoundingClientRect();
    // The box is about 95px tall, and above the chart it would cover the title of the section.
    const below = box.y - around.y < 100;
    place = {
      x: box.x + box.width / 2 - around.x,
      y: below ? box.bottom - around.y + 6 : box.y - around.y - 6,
      width: around.width,
      below,
    };
    active = index;
  }

  function onkeydown(event: KeyboardEvent, index: number) {
    const moves: Record<string, number> = {
      ArrowUp: -1,
      ArrowDown: 1,
      ArrowLeft: -7,
      ArrowRight: 7,
      Home: -index,
      End: days.length - 1 - index,
    };
    const move = moves[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const to = Math.min(days.length - 1, Math.max(0, index + move));
    stop = to;
    links[to]?.focus();
  }

  function onclick(event: MouseEvent, index: number) {
    // A finger cannot hover, so its first tap shows the day and its second one opens it.
    const touch = event instanceof PointerEvent && event.pointerType === "touch";
    if (!touch || active === index) return;
    event.preventDefault();
    if (event.currentTarget instanceof Element) show(index, event.currentTarget);
  }
</script>

{#snippet square(day: Day, index: number)}
  {const cell = $derived(offset + index)}
  <!-- Reaches over the gap, so that the box does not flicker between two days. -->
  <rect
    x={left + Math.floor(cell / 7) * 13 - 1.5}
    y={top + (cell % 7) * 13 - 1.5}
    width="13"
    height="13"
    fill="transparent"
    role="presentation"
    onpointerenter={(event) => event.pointerType !== "touch" && show(index, event.currentTarget)}
    onpointerleave={(event) => event.pointerType !== "touch" && (active = null)}
  />
  <rect
    x={left + Math.floor(cell / 7) * 13}
    y={top + (cell % 7) * 13}
    width="10"
    height="10"
    rx="2"
    class={["light-up pointer-events-none", shade(day)]}
    style:--delay="{Math.floor(cell / 7) * 12}ms"
  />
  {#if active === index}
    <rect
      x={left + Math.floor(cell / 7) * 13}
      y={top + (cell % 7) * 13}
      width="10"
      height="10"
      rx="2"
      class="pointer-events-none fill-none stroke-white"
    />
  {/if}
{/snippet}

<figure class="flex min-w-0 flex-col gap-3" {@attach playWhenSeen}>
  <div class="relative" bind:this={frame}>
    <!-- Right to left, so that a narrow screen starts at today. -->
    <div class="overflow-x-auto" dir="rtl" onscroll={() => (active = null)}>
      <svg
        viewBox="0 0 {left + weeks * 13 - 2} {top + 90}"
        class="block w-full min-w-[640px] [direction:ltr]"
        role={href ? "group" : "img"}
        aria-label="{plural(total, 'play')} on {plural(busy, 'day')} of the last {days.length}"
      >
        <g class="fill-smoke" font-size="9" aria-hidden="true">
          {#each months as month (month.column)}
            <text x={left + month.column * 13} y="9">{month.name}</text>
          {/each}
          {#each ["Mon", "Wed", "Fri"] as name, index (name)}
            <text x="0" y={top + index * 26 + 8}>{name}</text>
          {/each}
        </g>
        {#each days as day, index (day.bucket)}
          {#if href}
            <a
              bind:this={links[index]}
              href={href(day.bucket)}
              aria-label="{label(day)}: {plays(day)}"
              tabindex={index === reachable ? 0 : -1}
              class="outline-none"
              onclick={(event) => onclick(event, index)}
              onkeydown={(event) => onkeydown(event, index)}
              onfocus={(event) =>
                event.currentTarget.matches(":focus-visible") && show(index, event.currentTarget)
              }
              onblur={() => (active = null)}
            >
              {@render square(day, index)}
            </a>
          {:else}
            {@render square(day, index)}
          {/if}
        {/each}
      </svg>
    </div>
    {#if shown}
      <div
        bind:clientWidth={tipWidth}
        class="pointer-events-none absolute z-10 w-max max-w-full rounded-lg bg-graphite px-3 py-2 text-caption text-cloud shadow-raised"
        style:left="{Math.max(0, Math.min(place.width - tipWidth, place.x - tipWidth / 2))}px"
        style:top="{place.y}px"
        style:translate={place.below ? undefined : "0 -100%"}
        aria-hidden="true"
      >
        <p class="text-small font-medium text-white">{plays(shown)}</p>
        <p>{label(shown)}</p>
        {#if shown.plays > 0}
          {#if shown.listening_ms !== undefined}
            {const time = $derived(
              listeningTime(shown.listening_ms, shown.unknown_duration_plays ?? 0, shown.plays),
            )}
            <p>
              Listening time: {time.before}{time.value === "Unknown"
                ? time.value
                : count(time.value)}{time.unit}
            </p>
          {/if}
          <p>{compared(shown)}</p>
        {/if}
      </div>
    {/if}
  </div>
  <figcaption
    class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-caption text-cloud"
  >
    <span>
      {plural(total, "play")} on {plural(busy, "day")}.
      {#if best}
        {count(Math.round(average))} on an average day with plays. Most on
        {bucketLabel(best.bucket, "day")}, with {count(best.plays)}.
      {/if}
    </span>
    <span class="flex items-center gap-1" aria-hidden="true">
      Less
      <svg viewBox="0 0 62 10" width="62" height="10">
        {#each shades as fill, index (fill)}
          <rect x={index * 13} width="10" height="10" rx="2" class={fill} />
        {/each}
      </svg>
      More
    </span>
  </figcaption>
</figure>
