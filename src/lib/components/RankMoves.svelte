<script lang="ts">
  import { ordinal } from "#lib/format.ts";
  import { playWhenSeen } from "#lib/play-when-seen.ts";
  import { type Move, moves } from "#lib/ranks.ts";

  type Artist = { id?: number | undefined; name: string; plays: number };
  type Props = {
    /** Top artists of the span before and of this one, longer than what is shown. */
    before: Artist[];
    now: Artist[];
    /** The length of both, such as "30 days". */
    span: string;
  };
  let { before: listBefore, now: listNow, span }: Props = $props();

  const rows = 10;
  const row = 48;

  let active = $state<number | null>(null);

  const all = $derived(moves(listBefore, listNow, rows));
  const within = (rank: number | null): rank is number => rank !== null && rank <= rows;
  const old = $derived(
    all.filter((move) => within(move.before)).sort((a, b) => (a.before ?? 0) - (b.before ?? 0)),
  );
  const current = $derived(
    all.filter((move) => within(move.now)).sort((a, b) => (a.now ?? 0) - (b.now ?? 0)),
  );
  const height = $derived(Math.max(old.length, current.length) * row + 12);
  // Whoever is outside of the rows comes from, or goes to, the lower edge.
  const y = (rank: number | null) => (within(rank) ? (rank - 0.5) * row : height);

  const direction = ({ before, now }: Move) => Math.sign((before ?? Infinity) - (now ?? Infinity));
  const stroke = (move: Move) =>
    direction(move) > 0 ? "stroke-accent" : direction(move) < 0 ? "stroke-fault" : "stroke-fog";
  const text = (move: Move) =>
    direction(move) > 0 ? "text-accent" : direction(move) < 0 ? "text-fault" : "text-smoke";

  /** femme gives 200 at most; a full list may have left the artist out. */
  const whole = (list: Artist[]) => list.length < 200;

  function change({ before, now }: Move) {
    if (before === null) return whole(listBefore) ? "new" : "was lower";
    if (now === null) return whole(listNow) ? "not played" : "now lower";
    if (!within(before)) return `was ${ordinal(before)}`;
    if (!within(now)) return `now ${ordinal(now)}`;
    if (before === now) return "same place";
    return before > now ? `up ${before - now}` : `down ${now - before}`;
  }
</script>

{#snippet names(list: Move[], side: "before" | "now")}
  <ol class="min-w-0" aria-label={side === "now" ? `The last ${span}` : `The ${span} before`}>
    {#each list as move (move.id)}
      <li
        class={[
          "flex items-center gap-2 transition-opacity motion-reduce:transition-none",
          side === "before" && "flex-row-reverse text-right",
          active !== null && active !== move.id && "opacity-30",
        ]}
        style:height="{row}px"
        onpointerenter={() => (active = move.id)}
        onpointerleave={() => (active = null)}
      >
        <span class="w-5 shrink-0 text-center text-small text-smoke tabular-nums">
          {move[side]}
        </span>
        <span class="min-w-0">
          <a class="quiet-link block truncate text-small text-white" href="/artist/{move.id}">
            {move.name}
          </a>
          {#if side === "now" || !within(move.now)}
            <span class={["block truncate text-caption", text(move)]}>{change(move)}</span>
          {/if}
        </span>
      </li>
    {/each}
  </ol>
{/snippet}

<figure class="flex flex-col gap-3" {@attach playWhenSeen}>
  <div class="grid grid-cols-[1fr_3.5rem_1fr] gap-x-2 sm:grid-cols-[1fr_1fr_1fr]">
    <p class="text-right text-caption text-smoke" aria-hidden="true">The {span} before</p>
    <span></span>
    <p class="text-caption text-smoke" aria-hidden="true">The last {span}</p>
    {@render names(old, "before")}
    <svg
      viewBox="0 0 100 {height}"
      preserveAspectRatio="none"
      class="wipe w-full"
      style:height="{height}px"
      aria-hidden="true"
    >
      {#each all as move (move.id)}
        <line
          x1="0"
          x2="100"
          y1={y(move.before)}
          y2={y(move.now)}
          class={stroke(move)}
          stroke-width={active === move.id ? 3.5 : 2}
          opacity={active !== null && active !== move.id ? 0.15 : 1}
          vector-effect="non-scaling-stroke"
        />
      {/each}
    </svg>
    {@render names(current, "now")}
  </div>
  <figcaption class="text-caption text-cloud">
    Lines from or to the lower edge are artists outside of the first {rows}.
  </figcaption>
</figure>
