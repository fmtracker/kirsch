<script lang="ts">
  import { compactCount, plural } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import { tip } from "#lib/tip.ts";
  import Count from "./Count.svelte";

  /** Plays of each day of the week, from Monday. */
  let { days }: { days: number[] } = $props();

  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const most = $derived(Math.max(1, ...days));
  const total = $derived(days.reduce((sum, plays) => sum + plays, 0));
</script>

<ol
  class="flex h-full min-h-64 gap-2 sm:gap-3"
  aria-label="Plays by weekday"
  {@attach playWhenSeen}
>
  {#each days as plays, index (index)}
    <li
      class="flex min-w-0 flex-1 flex-col text-center text-caption"
      {@attach tip(
        `${names[index]}: ${plural(plays, "play")}, ${Math.round((plays / Math.max(1, total)) * 100)}%`,
      )}
    >
      <span class="glide basis-0" style:flex-grow={most - plays}></span>
      <span class="whitespace-nowrap text-silver tabular-nums">
        <!-- Five digits and more are wider than a bar on a phone. -->
        <Count value={plays} format={compactCount} /><span class="sr-only">plays</span>
      </span>
      <span
        class={[
          "glide grow-up mt-1 min-h-0.5 basis-0 rounded-md",
          plays === 0 ? "bg-graphite" : plays === most ? "bg-white" : "bg-accent",
        ]}
        style:flex-grow={plays}
        style:--delay="{index * 60}ms"
      ></span>
      <span class="mt-2 text-smoke">
        <span aria-hidden="true">{names[index]?.slice(0, 3)}</span>
        <span class="sr-only">{names[index]}</span>
      </span>
    </li>
  {/each}
</ol>
