<script lang="ts">
  import ArrowRight from "@tabler/icons-svelte-runes/icons/arrow-right";
  import ChartBar from "@tabler/icons-svelte-runes/icons/chart-bar";
  import Compass from "@tabler/icons-svelte-runes/icons/compass";
  import DeviceMobile from "@tabler/icons-svelte-runes/icons/device-mobile";
  import Headphones from "@tabler/icons-svelte-runes/icons/headphones";
  import History from "@tabler/icons-svelte-runes/icons/history";
  import PlugConnected from "@tabler/icons-svelte-runes/icons/plug-connected";
  import ShieldLock from "@tabler/icons-svelte-runes/icons/shield-lock";
  import UserHeart from "@tabler/icons-svelte-runes/icons/user-heart";
  import UserPlus from "@tabler/icons-svelte-runes/icons/user-plus";
  import World from "@tabler/icons-svelte-runes/icons/world";
  import Art from "#lib/components/Art.svelte";
  import ArtGrid from "#lib/components/ArtGrid.svelte";
  import Bars from "#lib/components/Bars.svelte";
  import Button from "#lib/components/Button.svelte";
  import FloatingArtists from "#lib/components/FloatingArtists.svelte";
  import Head from "#lib/components/Head.svelte";
  import Heatmap from "#lib/components/Heatmap.svelte";
  import ListeningClock from "#lib/components/ListeningClock.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import type { Icon } from "#lib/icon.ts";

  let { data } = $props();

  const site = $derived(data.site);

  const hours = [
    3, 2, 1, 0, 0, 1, 4, 11, 16, 12, 9, 10, 13, 12, 10, 12, 15, 19, 24, 28, 33, 39, 26, 12,
  ];
  const week = [31, 24, 45, 38, 52, 71, 64, 29, 35, 41, 33, 58, 83, 61];
  const year = Array.from({ length: 371 }, (_, i) => ({
    bucket: new Date(Date.UTC(2025, 0, 6 + i)).toISOString().slice(0, 10),
    plays: (i * 2_654_435) % 97 > 30 ? ((i * 31) % 47) + Math.floor(i / 12) : 0,
  }));
  // The names stand in when femme has no artists to show.
  const ranked = $derived(
    ["Portishead", "Boards of Canada", "Stereolab", "Slowdive"].map((name, i) => {
      const star = data.stars[i];
      return {
        key: i,
        name: star?.name ?? name,
        count: 214 - i * 47,
        art: star && { kind: "artists" as const, id: star.id },
      };
    }),
  );

  type Tile = { icon: Icon; title: string; text: string };
  const steps: Tile[] = [
    {
      icon: UserPlus,
      title: "Create your account",
      text: "All it takes is a username and a password.",
    },
    {
      icon: PlugConnected,
      title: "Connect your music",
      text: "Link your music app once. Your settings show you what to fill in.",
    },
    {
      icon: ChartBar,
      title: "Just press play",
      text: "Every song is counted for you. Come back any time to see what you have been into.",
    },
  ];
  const sources: Tile[] = $derived([
    {
      icon: DeviceMobile,
      title: "On your phone",
      text: "Pano Scrobbler for Android counts what you play in your music apps.",
    },
    {
      icon: World,
      title: "In your browser",
      text: "The Web Scrobbler extension counts what you play on music sites.",
    },
    {
      icon: Headphones,
      title: "In other apps",
      text: "Apps made for Last.fm or ListenBrainz work too, if they let you change the server.",
    },
    ...(site.features.imports
      ? [
          {
            icon: History,
            title: "From before today",
            text: "Bring your history from Last.fm, ListenBrainz, Spotify or Apple Music.",
          },
        ]
      : []),
  ]);
  const perks: Tile[] = [
    {
      icon: Compass,
      title: "Find music",
      text: "Get recommendations from the genres you play, without what you have already heard.",
    },
    {
      icon: UserHeart,
      title: "Find people",
      text: "See who shares your taste and which artists you have in common.",
    },
    {
      icon: ShieldLock,
      title: "Your data stays yours",
      text: "Make your profile private, download everything, or delete your account whenever you like.",
    },
  ];
</script>

<Head
  title={site.home_title || "Keep what you play"}
  description={
    site.description || `${site.name} keeps every play you make and shows you what you listen to.`
  }
/>

{#snippet tile({ icon: Mark, title, text }: Tile, step?: number)}
  <li class="card reveal flex flex-col gap-2">
    <span class="mb-2 flex items-center justify-between" aria-hidden="true">
      <span class="grid size-12 place-items-center rounded-full bg-slate text-accent">
        <Mark size={24} />
      </span>
      {#if step}<span class="text-title font-light text-fog">{step}</span>{/if}
    </span>
    <h3 class="text-sub">{title}</h3>
    <p class="text-cloud">{text}</p>
  </li>
{/snippet}

<div class="sections landing py-6">
  <section
    class="relative isolate flex min-h-[min(100svh-9rem,48rem)] flex-col items-center justify-center gap-6 py-44 text-center lg:py-24"
  >
    <h1 class="max-w-2xl text-head font-light wrap-anywhere md:text-display">
      {#if site.home_title}
        {site.home_title}
      {:else}
        Every play you make, kept and <span class="text-accent">counted</span>
      {/if}
    </h1>
    <p class="max-w-md text-sub wrap-anywhere text-silver">
      {site.home_text ||
        "See your favourite artists, your busiest hours and how your taste changes over the years."}
    </p>
    <div class="flex flex-wrap items-center justify-center gap-3">
      {#if site.features.sign_ups}
        <Button href="/register" variant="primary">
          Create an account <ArrowRight size={16} aria-hidden="true" />
        </Button>
      {/if}
      <Button href="/charts">See the charts</Button>
    </div>
    <!-- Last, so that the Tab key reaches the buttons first. -->
    <FloatingArtists artists={data.stars} />
  </section>

  {#if site.features.sign_ups}
    <section class="flex flex-col gap-6">
      <h2 class="text-title">Ready in three steps</h2>
      <ol class="grid gap-5 md:grid-cols-3">
        {#each steps as step, index (step.title)}{@render tile(step, index + 1)}{/each}
      </ol>
    </section>
  {/if}

  <section class="relative flex flex-col gap-6">
    <div class="glow" aria-hidden="true"></div>
    <div class="flex flex-col gap-2">
      <h2 class="text-title">Get to know your own taste</h2>
      <p class="text-cloud">An example of what your page could look like.</p>
    </div>
    <div class="grid gap-5 lg:grid-cols-2">
      <div class="card reveal flex flex-col gap-4 lg:row-span-2">
        <h3 class="text-sub">When you listen</h3>
        <ListeningClock {hours} label="Example day, plays by hour" class="m-auto w-full max-w-md" />
      </div>
      <div class="card reveal flex flex-col gap-4">
        <h3 class="text-sub">Who you play the most</h3>
        <RankList items={ranked} />
      </div>
      <div class="card reveal">
        <h3 class="text-sub">Your last two weeks</h3>
        <Bars
          name="Example plays by day"
          points={week.map((value, i) => ({ label: `Day ${i + 1}`, value }))}
        />
      </div>
      <div class="card reveal flex min-w-0 flex-col gap-4 lg:col-span-2">
        <h3 class="text-sub">Your whole year, day by day</h3>
        <Heatmap days={year} />
      </div>
    </div>
  </section>

  {#if data.artists.length >= 5}
    <section class="flex flex-col gap-6">
      <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 class="text-title">This week on {site.name}</h2>
        <a class="link text-small font-medium" href="/charts">See the charts</a>
      </div>
      <ArtGrid
        items={data.artists.map((artist) => ({
          key: artist.id,
          name: artist.name,
          href: `/artist/${artist.id}`,
          count: artist.plays,
          art: { kind: "artists", id: artist.id },
        }))}
      />
    </section>
  {/if}

  <section class="flex flex-col gap-6">
    <h2 class="text-title">Ways to bring your music</h2>
    <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {#each sources as source (source.title)}{@render tile(source)}{/each}
    </ul>
  </section>

  <section class="relative flex flex-col gap-6">
    <div class="glow" aria-hidden="true"></div>
    <h2 class="text-title">More than numbers</h2>
    <ul class="grid gap-5 md:grid-cols-3">
      {#each perks as perk (perk.title)}{@render tile(perk)}{/each}
    </ul>
  </section>

  {#if site.features.sign_ups}
    <section
      class="ambient reveal flex flex-col items-center gap-6 rounded-2xl px-5 py-16 text-center md:py-24"
    >
      <div class="ambient-light" aria-hidden="true"></div>
      {#if data.stars.length}
        <div class="flex -space-x-3" aria-hidden="true">
          {#each data.stars.slice(0, 5) as star (star.id)}
            <Art kind="artists" id={star.id} size={56} class="ring-2 ring-white" />
          {/each}
        </div>
      {/if}
      <h2 class="text-head font-light">Start counting today</h2>
      <p class="max-w-md text-white">The next song you play could be the first one you keep.</p>
      <Button href="/register" variant="white">
        Create an account <ArrowRight size={16} aria-hidden="true" />
      </Button>
    </section>
  {/if}
</div>

<style>
  .landing {
    gap: 80px;
  }
  .glow {
    position: absolute;
    z-index: -1;
    inset: -160px calc(50% - 50vw);
    background: radial-gradient(
      closest-side,
      color-mix(in oklab, var(--color-accent) 16%, transparent),
      transparent
    );
    pointer-events: none;
  }
  @media (width >= 768px) {
    .landing {
      gap: 128px;
    }
  }
  /* Tied to the scroll itself. A browser that cannot shows everything in place. */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .reveal {
        animation: reveal ease-out both;
        animation-timeline: view();
        animation-range: entry 0% entry 260px;
      }
      .glow {
        animation: pass linear both;
        animation-timeline: view();
      }
      /* The cards of a row start further down one after the other, and meet in line. */
      @media (width >= 768px) {
        .reveal:nth-child(2) {
          --rise: 88px;
        }
        .reveal:nth-child(3) {
          --rise: 136px;
        }
        .reveal:nth-child(4) {
          --rise: 184px;
        }
      }
    }
  }
  @keyframes reveal {
    from {
      opacity: 0;
      translate: 0 var(--rise, 40px);
    }
  }
  @keyframes pass {
    from {
      translate: 0 -160px;
    }
    to {
      translate: 0 160px;
    }
  }
</style>
