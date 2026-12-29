<script lang="ts">
  import { countryName, isOnMap } from "#lib/countries.ts";
  import { count, plural } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import { tip } from "#lib/tip.ts";
  import { rampPosition, rampTicks } from "#lib/ramp.ts";
  import world from "#lib/world.svg";
  import Count from "./Count.svelte";

  /** Plays by the country of their artist, a two-letter code. */
  let { countries }: { countries: { name: string; plays: number }[] } = $props();

  let active = $state<string | null>(null);

  const most = $derived(Math.max(1, ...countries.map((country) => country.plays)));
  // The most played are drawn last, so that their borders and dots lie on top.
  const drawn = $derived(countries.filter((country) => isOnMap(country.name)).toReversed());
  const missing = $derived(countries.filter((country) => !isOnMap(country.name)));
  const total = $derived(countries.reduce((sum, country) => sum + country.plays, 0));
  const shown = $derived(countries.find((country) => country.name === active));

  const middle = "var(--color-accent)";
  const low = `color-mix(in oklab, ${middle} 45%, black)`;
  const high = `color-mix(in oklab, ${middle} 10%, white)`;

  /** The same colour as the legend's gradient at that place. */
  function shade(plays: number) {
    const at = rampPosition(plays, most) * 200;
    return at < 100
      ? `color-mix(in oklab, ${middle} ${at}%, ${low})`
      : `color-mix(in oklab, ${high} ${at - 100}%, ${middle})`;
  }
</script>

<figure class="flex min-w-0 flex-col gap-4" {@attach playWhenSeen}>
  <p class="text-small text-cloud tabular-nums" aria-hidden="true">
    <Count
      value={total}
      format={(n) =>
        `${plural(n, "play")} from ${plural(countries.length, "country", "countries")}`
      }
    />
  </p>
  <svg viewBox="0 0 1000 454" class="block w-full" aria-hidden="true">
    <use href="{world}#land" class="fill-graphite stroke-obsidian" stroke-width="0.6" />
    {#each drawn as country, index (country.name)}
      <use
        href="{world}#{country.name}"
        class={["country", active === country.name ? "stroke-white" : "stroke-obsidian"]}
        stroke-width={active === country.name ? 1.4 : 0.6}
        style:fill={shade(country.plays)}
        style:animation-delay="{(drawn.length - index) * 18}ms"
        onpointerenter={() => (active = country.name)}
        onpointerleave={() => (active = null)}
        role="presentation"
        {@attach tip(`${countryName(country.name)}: ${plural(country.plays, "play")}`, {
          touch: true,
          picture: `/flags/${country.name}.svg`,
        })}
      />
    {/each}
  </svg>
  <!-- Not on the table itself: Firefox would still show its caption. -->
  <div class="sr-only">
    <table>
      <caption>
        Plays by the artist's country
      </caption>
      <tbody>
        {#each countries as country (country.name)}
          <tr>
            <th scope="row">{countryName(country.name)}</th>
            <td>{country.plays}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <figcaption class="flex flex-col gap-3 text-caption text-cloud">
    <div class="w-full max-w-sm" aria-hidden="true">
      <div
        class="relative h-2 rounded-full"
        style:background="linear-gradient(to right in oklab, {low}, {middle}, {high})"
      >
        {#if shown}
          <span
            class="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-white outline-2 outline-obsidian"
            style:left="{rampPosition(shown.plays, most) * 100}%"
          ></span>
        {/if}
      </div>
      <div class="relative mt-1.5 h-4 tabular-nums">
        {#each rampTicks(most) as tick (tick)}
          {const at = $derived(rampPosition(tick, most) * 100)}
          <span class="absolute whitespace-nowrap" style:left="{at}%" style:translate="-{at}%">
            {count(tick)}
          </span>
        {/each}
      </div>
    </div>
    <p>
      Plays by the artist's country, where it is known. Each tenfold is an equal step of colour.
      {#if missing.length > 0}
        Not on the map:
        {missing
          .map((country) => `${countryName(country.name)} (${count(country.plays)})`)
          .join(", ")}.
      {/if}
    </p>
  </figcaption>
</figure>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .country {
      animation: light 500ms ease-out backwards;
    }
  }
  @keyframes light {
    from {
      opacity: 0;
    }
  }
</style>
