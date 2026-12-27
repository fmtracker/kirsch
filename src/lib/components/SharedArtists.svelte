<script lang="ts">
  import type { Shared } from "#lib/compare.ts";
  import { count } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import Art from "./Art.svelte";

  type Props = { people: readonly [string, string]; artists: Shared[] };
  let { people, artists }: Props = $props();

  const colors = ["bg-accent", "bg-silver"] as const;
</script>

<div class="card flex flex-col gap-3" {@attach playWhenSeen}>
  <div class="flex justify-between gap-5 px-2 text-small text-cloud" aria-hidden="true">
    {#each people as person, side (person)}
      <span class={["flex min-w-0 items-center gap-2", side === 1 && "flex-row-reverse"]}>
        <span class={["size-2.5 shrink-0 rounded-full", colors[side]]}></span>
        <span class="truncate">{person}</span>
      </span>
    {/each}
  </div>
  <ol class="grid gap-x-10 lg:grid-cols-2">
    {#each artists as { id, name, plays }, index (id)}
      <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
        <Art kind="artists" {id} size={40} />
        <div class="min-w-0 flex-1">
          <a class="quiet-link block truncate text-white" href="/artist/{id}">{name}</a>
          <div class="flex items-center gap-3 text-small tabular-nums">
            {#each plays as own, side (side)}
              <span
                class={[
                  "w-12 shrink-0",
                  side === 1 && "order-last text-right",
                  own >= plays[1 - side]! ? "text-white" : "text-smoke",
                ]}
              >
                <span class="sr-only">{people[side]}:</span>
                {count(own)}
              </span>
            {/each}
            <span
              class="grow-right flex h-1.5 min-w-0 flex-1 gap-0.5"
              style:--delay="{Math.min(index, 12) * 40}ms"
              aria-hidden="true"
            >
              {#each plays as own, side (side)}
                <span class={["min-w-1 rounded-full", colors[side]]} style:flex="{own} 1 0"></span>
              {/each}
            </span>
          </div>
        </div>
      </li>
    {/each}
  </ol>
</div>
