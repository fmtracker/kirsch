<script lang="ts">
  import { plural } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import { tip } from "#lib/tip.ts";

  type Props = {
    /** Plays of each hour of the day, 0 to 23. */
    hours: number[];
    label?: string;
    /** The picture in the middle. */
    cover?: { kind: "albums" | "artists"; id: number } | undefined;
    class?: string;
  };
  let { hours, label = "Plays by hour of the day", cover, class: extra }: Props = $props();

  const id = $props.id();
  const inner = 38;
  const outer = 92;
  const rings = [inner, 56, 74, outer];

  const most = $derived(Math.max(0, ...hours));
  const peak = $derived(most > 0 ? hours.indexOf(most) : -1);
  const two = (hour: number) => String(hour).padStart(2, "0");

  function point(radius: number, hour: number) {
    // Midnight is at the top.
    const angle = (hour / 24) * 2 * Math.PI - Math.PI / 2;
    return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
  }

  function sector(hour: number, radius: number) {
    const from = hour + 0.1;
    const to = hour + 0.9;
    return `M${point(inner, from)}L${point(radius, from)}A${radius} ${radius} 0 0 1 ${point(radius, to)}L${point(inner, to)}A${inner} ${inner} 0 0 0 ${point(inner, from)}Z`;
  }
</script>

<figure class={["min-w-0", extra]} {@attach playWhenSeen}>
  <svg
    viewBox="-112 -112 224 224"
    class="block w-full"
    role="img"
    aria-label={
      peak < 0
        ? `${label}: no plays`
        : `${label}: most between ${two(peak)}:00 and ${two((peak + 1) % 24)}:00`
    }
  >
    {#each rings as radius (radius)}
      <circle r={radius} fill="none" class="stroke-accent" opacity="0.25" stroke-width="0.75" />
    {/each}
    {#each hours as plays, hour (hour)}
      {#if plays > 0}
        <path
          d={sector(hour, inner + Math.max(3, (plays / most) * (outer - inner)))}
          class={["glide grow-out", hour === peak ? "fill-white" : "fill-accent"]}
          style:--delay="{hour * 25}ms"
          {@attach tip(`${two(hour)}:00, ${plural(plays, "play")}`)}
        />
      {/if}
    {/each}
    {#each [0, 6, 12, 18] as hour (hour)}
      <text
        x={point(103, hour).split(" ")[0]}
        y={point(103, hour).split(" ")[1]}
        text-anchor="middle"
        dominant-baseline="central"
        class="fill-smoke"
        font-size="10"
      >
        {two(hour)}
      </text>
    {/each}
    {#if cover}
      <clipPath id="{id}-middle"><circle r={inner - 6} /></clipPath>
      <image
        href="/art/{cover.kind}/{cover.id}?size=medium"
        x={6 - inner}
        y={6 - inner}
        width={(inner - 6) * 2}
        height={(inner - 6) * 2}
        preserveAspectRatio="xMidYMid slice"
        clip-path="url(#{id}-middle)"
      />
    {/if}
  </svg>
  <!-- Not on the table itself: Firefox would still show its caption. -->
  <div class="sr-only">
    <table>
      <caption>
        {label}
      </caption>
      <tbody>
        {#each hours as plays, hour (hour)}
          <tr>
            <th scope="row">{two(hour)}:00</th>
            <td>{plays}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</figure>
