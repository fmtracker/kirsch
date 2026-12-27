<script lang="ts">
  import { bucketLabel, dateFormat, ordinal, plural } from "#lib/format.ts";
  import { palette } from "#lib/palette.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import { type Place, rankLines } from "#lib/ranks.ts";
  import { tip } from "#lib/tip.ts";

  type Artist = { id?: number | undefined; name: string; plays: number };
  /** Calendar months without gaps, oldest first, each with its top artists. */
  let { months }: { months: { month: string; items: Artist[] }[] } = $props();

  const id = $props.id();
  const column = 80;
  const row = 42;
  const radius = 15;
  const left = 34;
  const top = 34;
  const names = 170;

  /** With `line`, the line above shows it: the keyboard and a finger have no pointer to show it at. */
  let active = $state<{ artist: number; month: number; line: boolean } | null>(null);

  const lines = $derived(rankLines(months.map(({ items }) => items)));
  const rows = $derived(Math.max(0, ...months.map(({ items }) => items.length)));
  const width = $derived(left + (months.length - 1) * column + radius + names);
  const height = $derived(top + rows * row);
  // The most prominent artists are drawn last, so that their lines lie on top.
  const drawn = $derived(
    lines
      .map((line, index) => ({ ...line, color: palette[index] ?? "var(--color-steel)" }))
      .toReversed(),
  );
  const lit = $derived(lines.find((line) => line.id === active?.artist));
  const shown = $derived.by(() => {
    if (!active?.line) return null;
    const { artist, month } = active;
    const line = lines.find((entry) => entry.id === artist);
    const place = line?.places.find((entry) => entry.month === month);
    return line && place ? describe(line.name, place) : null;
  });

  const describe = (name: string, { rank, month, plays }: Place) =>
    `${name}: ${ordinal(rank)} in ${bucketLabel(months[month]!.month, "month")}, ${plural(plays, "play")}`;
  const x = (month: number) => left + month * column;
  const y = (rank: number) => top + (rank - 0.5) * row;
  const monthName = (month: string) =>
    dateFormat("UTC", { month: "short" }).format(new Date(`${month}-01T00:00:00Z`));
  const short = (name: string) => (name.length > 18 ? `${name.slice(0, 17).trimEnd()}…` : name);

  /** Joins places of months in a row; a month outside of the list breaks the line. */
  function path(places: Place[]) {
    return places
      .map(({ month, rank }, index) => {
        const before = places[index - 1];
        if (before?.month !== month - 1) return `M${x(month)} ${y(rank)}`;
        const middle = x(month) - column / 2;
        return `C${middle} ${y(before.rank)} ${middle} ${y(rank)} ${x(month)} ${y(rank)}`;
      })
      .join("");
  }

  function onclick(event: MouseEvent, artist: number, month: number) {
    // A finger cannot hover, so its first tap shows the artist and its second one opens it.
    const touch = event instanceof PointerEvent && event.pointerType === "touch";
    if (!touch || (active?.artist === artist && active.month === month)) return;
    event.preventDefault();
    active = { artist, month, line: true };
  }
</script>

<figure class="flex min-w-0 flex-col gap-3" {@attach playWhenSeen}>
  <p class="min-h-5 text-small text-cloud tabular-nums" aria-hidden="true">
    {#if shown}
      {shown}
    {:else}
      The {rows} most played artists of each month
    {/if}
  </p>
  <!-- Right to left, so that a narrow screen starts at this month. -->
  <div class="overflow-x-auto" dir="rtl">
    <svg
      viewBox="0 0 {width} {height}"
      class="wipe mx-auto block w-full [direction:ltr]"
      style:min-width="{width * 0.8}px"
      style:max-width="{width * 1.25}px"
      role="group"
      aria-label="Top artists by month"
    >
      <clipPath id="{id}-round" clipPathUnits="objectBoundingBox">
        <circle cx="0.5" cy="0.5" r="0.5" />
      </clipPath>
      <g class="fill-smoke" font-size="12" text-anchor="middle" aria-hidden="true">
        {#each months as { month }, index (month)}
          <text x={x(index)} y="14">{monthName(month)}</text>
        {/each}
        {#each { length: rows }, index}
          <text x="6" y={y(index + 1)} dominant-baseline="central">{index + 1}</text>
        {/each}
      </g>
      <g fill="none" stroke-width="3">
        {#each drawn as line (line.id)}
          <path class="line" d={path(line.places)} stroke={line.color} opacity={lit ? 0.2 : 1} />
        {/each}
        <!-- A path of its own: moving the line to the top would take the focus and the click. -->
        {#if lit}
          <path d={path(lit.places)} class="stroke-white" />
        {/if}
      </g>
      {#each drawn as line (line.id)}
        <g class="line" opacity={lit && lit.id !== line.id ? 0.2 : 1}>
          {#each line.places as place (place.month)}
            {const last = $derived(place.month === months.length - 1)}
            <a
              href="/artist/{line.id}"
              tabindex={last ? 0 : -1}
              aria-hidden={last ? undefined : "true"}
              aria-label="{line.name}, {ordinal(place.rank)} this month"
              onclick={(event) => onclick(event, line.id, place.month)}
              onpointerenter={(event) =>
                event.pointerType !== "touch" &&
                (active = { artist: line.id, month: place.month, line: false })
              }
              {@attach tip(describe(line.name, place))}
              onpointerleave={(event) => event.pointerType !== "touch" && (active = null)}
              onfocus={(event) =>
                event.currentTarget.matches(":focus-visible") &&
                (active = { artist: line.id, month: place.month, line: true })
              }
              onblur={() => (active = null)}
            >
              <circle
                cx={x(place.month)}
                cy={y(place.rank)}
                r={radius + 2}
                class="fill-graphite"
                stroke={lit?.id === line.id ? "var(--color-white)" : line.color}
                stroke-width="2"
              />
              <image
                href="/art/artists/{line.id}?size=small"
                x={x(place.month) - radius}
                y={y(place.rank) - radius}
                width={radius * 2}
                height={radius * 2}
                preserveAspectRatio="xMidYMid slice"
                clip-path="url(#{id}-round)"
              />
              {#if last}
                <text
                  x={x(place.month) + radius + 12}
                  y={y(place.rank)}
                  dominant-baseline="central"
                  font-size="14"
                  class="fill-white"
                >
                  {short(line.name)}
                </text>
              {/if}
            </a>
          {/each}
        </g>
      {/each}
    </svg>
  </div>
  <!-- A table ignores the width of sr-only, and its long rows would widen the page. -->
  <div class="sr-only">
    <table>
      <caption>
        Top artists by month
      </caption>
      <tbody>
        {#each months as { month, items } (month)}
          <tr>
            <th scope="row">{bucketLabel(month, "month")}</th>
            <td>
              {items.map((item, index) => `${index + 1}. ${item.name}`).join(", ") || "No plays"}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</figure>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .line {
      transition: opacity 150ms;
    }
  }
</style>
