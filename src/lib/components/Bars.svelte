<script lang="ts">
  import { plural } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import { tip } from "#lib/tip.ts";
  import Count from "./Count.svelte";

  type Props = { name: string; points: { label: string; value: number }[] };
  let { name, points }: Props = $props();

  let active = $state<number | null>(null);
  /** The keyboard has no pointer to show the value at, so the line above does. */
  let keyed = $state(false);
  const most = $derived(Math.max(1, ...points.map((point) => point.value)));
  const shown = $derived(!keyed || active === null ? null : points[active]);
  const total = $derived(points.reduce((sum, point) => sum + point.value, 0));
  /** Of the whole width, so that bars also glide when a new period has more or fewer of them. */
  const step = $derived(100 / Math.max(1, points.length));

  function describe(point: { label: string; value: number }) {
    return `${point.label}: ${plural(point.value, "play")}`;
  }

  function onkeydown(event: KeyboardEvent) {
    const last = points.length - 1;
    const from = active ?? last;
    const to =
      event.key === "ArrowLeft"
        ? from - 1
        : event.key === "ArrowRight"
          ? from + 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (to === null) return;
    event.preventDefault();
    keyed = true;
    active = Math.min(last, Math.max(0, to));
  }
</script>

<figure class="min-w-0" {@attach playWhenSeen}>
  <p class="h-6 text-small text-cloud tabular-nums" aria-hidden="true">
    {#if shown}{describe(shown)}{/if}
    <!-- Hidden and not removed, or it would count up again. -->
    <span hidden={shown != null}><Count value={total} format={(n) => plural(n, "play")} /></span>
  </p>
  <div
    role="slider"
    tabindex="0"
    aria-label={name}
    aria-valuemin={0}
    aria-valuemax={Math.max(0, points.length - 1)}
    aria-valuenow={active ?? Math.max(0, points.length - 1)}
    aria-valuetext={
      points[active ?? points.length - 1]
        ? describe(points[active ?? points.length - 1]!)
        : "No data"
    }
    {onkeydown}
    onblur={() => (active = null)}
    onpointerleave={() => (active = null)}
    class="rounded-md"
  >
    <!-- In percent and not in a stretched box, which would stretch the corners too. -->
    <svg class="block h-40 w-full" aria-hidden="true">
      {#each points as point, index (index)}
        {const height = $derived(point.value === 0 ? 0 : Math.max(2, (point.value / most) * 100))}
        <rect
          x="{(index + 0.1) * step}%"
          y="{100 - height}%"
          width="{step * 0.8}%"
          height="{height}%"
          class={[
            "glide grow-up [rx:var(--radius-md)]",
            index === active ? "fill-white" : "fill-accent",
          ]}
          style:--delay="{(index / points.length) * 400}ms"
        />
        <rect
          x="{index * step}%"
          y="0"
          width="{step}%"
          height="100%"
          fill="transparent"
          onpointerenter={() => {
            keyed = false;
            active = index;
          }}
          {@attach tip(describe(point), { touch: true })}
          role="presentation"
        />
      {/each}
      <line x1="0" x2="100%" y1="100%" y2="100%" class="pointer-events-none stroke-ash" />
    </svg>
  </div>
  <!-- Not on the table itself: Firefox would still show its caption. -->
  <div class="sr-only">
    <table>
      <caption>
        {name}
      </caption>
      <thead>
        <tr>
          <th scope="col">When</th>
          <th scope="col">Plays</th>
        </tr>
      </thead>
      <tbody>
        {#each points as point, index (index)}
          <tr>
            <th scope="row">{point.label}</th>
            <td>{point.value}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <figcaption class="mt-1 flex justify-between text-caption text-smoke">
    <span>{points[0]?.label}</span>
    <span>{points.at(-1)?.label}</span>
  </figcaption>
</figure>
