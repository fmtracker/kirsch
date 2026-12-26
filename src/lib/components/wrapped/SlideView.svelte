<script lang="ts">
  import Art from "#lib/components/Art.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import { bucketLabel, count, plural } from "#lib/format.ts";
  import type { Entry, Slide } from "#lib/wrapped.ts";
  import Count from "#lib/components/Count.svelte";

  let { slide, username, name }: { slide: Slide; username: string; name: string } = $props();

  const two = (hour: number) => String(hour).padStart(2, "0");

  /** The picture behind the slide. */
  const behind = $derived.by(() => {
    if (slide.kind === "artist") return { kind: "artists", id: slide.artist.id };
    if (slide.kind === "artists") return { kind: "artists", id: slide.entries[0]?.id };
    if (slide.kind === "album") return { kind: "albums", id: slide.album.id };
    return null;
  });
  const peakDay = $derived.by(() => {
    if (slide.kind !== "peak") return "";
    if (slide.bucket.length > 7) return bucketLabel(slide.bucket, "day");
    return new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(
      new Date(`${slide.bucket}-01T00:00:00Z`),
    );
  });
</script>

{#snippet ranked(entries: Entry[], kind?: "artists")}
  <ol class="flex w-full flex-col gap-3 px-5 text-left">
    {#each entries as entry, index (index)}
      <li class="rise flex items-center gap-4" style:--step={index + 1}>
        <span class="w-6 text-title font-light text-accent">{index + 1}</span>
        {#if kind}<Art {kind} id={entry.id} size={56} eager />{/if}
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sub text-white">{entry.name}</span>
          <span class="block truncate text-small text-cloud">
            {entry.artist ? `${entry.artist} · ` : ""}{plural(entry.plays, "play")}
          </span>
        </span>
      </li>
    {/each}
  </ol>
{/snippet}

<div class="relative flex min-h-full flex-col items-center justify-center gap-6 py-6 text-center">
  <div class="absolute inset-0 -z-10 overflow-hidden rounded-2xl" aria-hidden="true">
    {#if behind?.id != null}
      <img
        src="/art/{behind.kind}/{behind.id}?size=small"
        alt=""
        class="drift h-full w-full scale-125 object-cover opacity-40 blur-3xl saturate-150"
      />
    {:else}
      <div class="drift h-full w-full bg-radial from-slate to-void to-70%"></div>
    {/if}
  </div>

  {#if slide.kind === "intro"}
    <p class="rise text-sub text-cloud">{username}, this was your</p>
    <h1 class="pop text-display font-light text-balance">{name}</h1>
    <p class="rise text-sub text-cloud" style:--step={4}>in music</p>
  {:else if slide.kind === "plays"}
    <p class="rise text-sub text-cloud">You pressed play</p>
    <p class="pop text-display font-light text-accent tabular-nums">
      <Count value={slide.plays} duration={1600} />
    </p>
    <p class="rise text-sub text-cloud" style:--step={3}>times</p>
    <p class="rise text-body text-silver" style:--step={6}>
      {plural(slide.artists, "artist")} · {plural(slide.albums, "album")} ·
      {plural(slide.tracks, "track")}
    </p>
  {:else if slide.kind === "artist"}
    <p class="rise text-sub text-cloud">Your top artist was</p>
    <div class="pop">
      <Art kind="artists" id={slide.artist.id} size={256} eager />
    </div>
    <h1 class="rise text-head font-light" style:--step={4}>{slide.artist.name}</h1>
    <p class="rise text-sub text-accent" style:--step={6}>{plural(slide.artist.plays, "play")}</p>
  {:else if slide.kind === "artists"}
    <h1 class="rise text-title font-medium">Your top artists</h1>
    {@render ranked(slide.entries, "artists")}
  {:else if slide.kind === "tracks"}
    <h1 class="rise text-title font-medium">Your top tracks</h1>
    {@render ranked(slide.entries)}
  {:else if slide.kind === "album"}
    <p class="rise text-sub text-cloud">The album you kept coming back to</p>
    <div class="pop w-64">
      <Art kind="albums" id={slide.album.id} size={256} eager />
    </div>
    <h1 class="rise text-title font-medium" style:--step={4}>{slide.album.name}</h1>
    <p class="rise text-body text-cloud" style:--step={5}>
      {slide.album.artist} · {plural(slide.album.plays, "play")}
    </p>
  {:else if slide.kind === "genres"}
    <p class="rise text-sub text-cloud">You sounded like</p>
    <ol class="flex flex-col gap-2">
      {#each slide.entries as genre, index (index)}
        <li
          class={[
            "rise font-light",
            index === 0 ? "text-head text-accent" : "text-title text-white",
          ]}
          style:--step={index + 1}
        >
          {genre.name}
        </li>
      {/each}
    </ol>
  {:else if slide.kind === "clock"}
    <p class="rise text-sub text-cloud">Your favourite hour was</p>
    <h1 class="pop text-head font-light">{two(slide.peak)}:00</h1>
    <ListeningClock hours={slide.hours} class="rise w-full max-w-80" />
  {:else if slide.kind === "peak"}
    <p class="rise text-sub text-cloud">Your biggest {slide.bucket.length > 7 ? "day" : "month"}</p>
    <h1 class="pop text-head font-light">{peakDay}</h1>
    <p class="rise text-sub text-accent" style:--step={3}>
      <Count value={slide.plays} duration={1600} format={(n) => plural(n, "play")} />
    </p>
    {#if slide.streak > 1}
      <p class="rise text-body text-silver" style:--step={6}>
        Your longest streak was {count(slide.streak)} days in a row.
      </p>
    {/if}
  {:else}
    <h1 class="pop text-head font-light">That was {name}</h1>
    <p class="rise text-body text-cloud" style:--step={3}>Save the card and show it off.</p>
  {/if}
</div>

<style>
  @media (prefers-reduced-motion: no-preference) {
    :global(.rise) {
      animation: rise 600ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
      animation-delay: calc(var(--step, 0) * 120ms);
    }
    .pop {
      animation: pop 800ms cubic-bezier(0.2, 1.3, 0.4, 1) 200ms both;
    }
    .drift {
      animation: drift 8s ease-in-out infinite alternate;
    }
  }
  @keyframes -global-rise {
    from {
      opacity: 0;
      translate: 0 24px;
    }
  }
  @keyframes pop {
    from {
      opacity: 0;
      scale: 0.6;
    }
  }
  @keyframes drift {
    to {
      scale: 1.5;
      rotate: 12deg;
    }
  }
</style>
