<script lang="ts">
  import Globe from "phosphor-svelte/lib/GlobeHemisphereWestIcon";
  import { isOnMap } from "#lib/countries.ts";
  import { count, plural } from "#lib/format.ts";
  import type { Ranked } from "#lib/items.ts";
  import { tinted } from "#lib/picture.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import Art from "./Art.svelte";
  import Flag from "./Flag.svelte";

  type Props = { items: Ranked[]; start?: number; unit?: string };
  let { items, start = 1, unit = "play" }: Props = $props();

  const most = $derived(Math.max(1, ...items.map((item) => item.count)));
</script>

<ol class="flex flex-col" {start} {@attach playWhenSeen}>
  {#each items as item, index (item.key)}
    <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite" {@attach tinted}>
      <span class="w-7 shrink-0 text-right text-small text-smoke tabular-nums">
        {start + index}
      </span>
      {#if item.art}
        <Art kind={item.art.kind} id={item.art.id} size={48} />
      {:else if item.country}
        <!-- The name stands beside it. Codes such as that of the Soviet Union have no flag here. -->
        <span class="flex w-6 shrink-0 justify-center text-smoke" aria-hidden="true">
          {#if isOnMap(item.country)}
            <Flag country={item.country} />
          {:else}
            <Globe size={18} />
          {/if}
        </span>
      {/if}
      <span class="min-w-0 flex-1 truncate">
        {#if item.href}
          <a class="quiet-link text-white" href={item.href}>{item.name}</a>
        {:else}
          <span class="text-white">{item.name}</span>
        {/if}
        {#if item.sub}
          <span class="block truncate text-small text-cloud">
            {#if item.subHref}
              <a class="quiet-link" href={item.subHref}>{item.sub}</a>
            {:else}
              {item.sub}
            {/if}
          </span>
        {/if}
      </span>
      <span class="h-1.5 w-5 shrink-0 rounded-full bg-ash sm:w-12" aria-hidden="true">
        <span
          class="glide grow-right block h-full rounded-full bg-(--tint,var(--color-accent))"
          style:--delay="{Math.min(index, 12) * 40}ms"
          style:width="{(item.count / most) * 100}%"
        ></span>
      </span>
      <!-- As wide for every count, so that the bars stand in line. -->
      <span
        class={[
          "shrink-0 text-right text-small text-cloud tabular-nums",
          unit === "play" ? "min-w-9 sm:min-w-11" : "min-w-20",
        ]}
      >
        {#if unit === "play"}
          {#if item.countHref}
            <a
              class="link"
              href={item.countHref}
              aria-label="{plural(item.count, 'play')} of {item.name}, by track"
            >
              {count(item.count)}
            </a>
          {:else}
            {count(item.count)}<span class="sr-only">plays</span>
          {/if}
        {:else}
          {plural(item.count, unit)}
        {/if}
      </span>
    </li>
  {/each}
</ol>
