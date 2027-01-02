<script lang="ts">
  import Headphones from "phosphor-svelte/lib/HeadphonesIcon";
  import Repeat from "phosphor-svelte/lib/RepeatIcon";
  import Sparkles from "phosphor-svelte/lib/SparkleIcon";
  import TrendUp from "phosphor-svelte/lib/TrendUpIcon";
  import { page } from "$app/state";
  import Art from "#lib/components/Art.svelte";
  import Backdrop from "#lib/components/Backdrop.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Head from "#lib/components/Head.svelte";
  import Pager from "#lib/components/Pager.svelte";
  import Title from "#lib/components/Title.svelte";
  import { count, decimal, plural } from "#lib/format.ts";
  import type { Icon } from "#lib/icon.ts";
  import { withQuery } from "#lib/page.ts";
  import { tinted } from "#lib/picture.ts";

  let { data } = $props();

  type Entry = (typeof data.items)[number];
  type Side = { icon: Icon; title: string; note: string; items: (Named & { value: string })[] };
  type Named = Pick<Entry, "id" | "name" | "artist">;

  const kinds = [
    { kind: "artists", name: "Artists" },
    { kind: "albums", name: "Albums" },
    { kind: "tracks", name: "Tracks" },
  ] as const;
  const one = $derived(data.kind.slice(0, -1) as "artist" | "album" | "track");
  const podium = $derived(data.page === 1 ? data.items.slice(0, 3) : []);
  const rest = $derived(data.items.slice(podium.length));
  const start = $derived(data.start + podium.length);
  const most = $derived(Math.max(1, ...rest.map((item) => item.listeners)));
  const known = $derived(data.items.filter((item) => item.yours > 0).length);
  const sides = $derived(
    (
      [
        {
          icon: TrendUp,
          title: "On the rise",
          note: "Most plays gained over the week before",
          items: data.rising.map((item) => ({ ...item, value: `+${count(item.gain)}` })),
        },
        {
          icon: Repeat,
          title: "On repeat",
          note: "Most plays by each listener",
          items: data.replayed.map((item) => ({ ...item, value: `${decimal(item.each)}×` })),
        },
        {
          icon: Sparkles,
          title: "New to you",
          note: "Popular, close to your taste and never played",
          items: data.unheard.map((item) => ({
            ...item,
            value: plural(item.listeners, "listener"),
          })),
        },
      ] satisfies Side[]
    ).filter((side) => side.items.length > 0),
  );
</script>

<Head title="Charts" description="What everyone on {data.site.name} played lately." />

{#snippet change({ plays, before }: Entry)}
  {#if before === 0}
    <span class="text-accent">New</span>
  {:else if before !== null && plays !== before}
    <span class={plays > before ? "text-accent" : "text-smoke"}>
      {plays > before ? "+" : "−"}{count(Math.abs(plays - before))}
      <span class="sr-only">plays compared with the week before</span>
    </span>
  {/if}
{/snippet}

{#snippet place(item: Entry, index: number)}
  {const first = $derived(index === 0)}
  <li
    class={[
      "card flex min-w-0 gap-5",
      first ? "col-span-2 flex-col sm:flex-row sm:items-center" : "flex-col",
    ]}
  >
    <a
      href="/{one}/{item.id}"
      tabindex="-1"
      aria-hidden="true"
      class={["block shrink-0", first ? "w-full sm:w-1/2" : "w-full"]}
    >
      <Art kind={data.kind} id={item.id} size={first ? 280 : 220} fluid eager />
    </a>
    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <span class={["font-light text-accent tabular-nums", first ? "text-head" : "text-title"]}>
        {index + 1}
      </span>
      <h2 class={first ? "line-clamp-3 text-title" : "truncate text-body"}>
        <a class="quiet-link" href="/{one}/{item.id}">{item.name}</a>
      </h2>
      {#if item.artist}<p class="truncate text-small text-cloud">{item.artist}</p>{/if}
      <p class="mt-1 text-small text-silver tabular-nums">{plural(item.listeners, "listener")}</p>
      <p class="text-small text-smoke tabular-nums">
        {plural(item.plays, "play")}
        {@render change(item)}
      </p>
      {#if item.yours > 0}
        <p class="text-small text-smoke tabular-nums">{count(item.yours)} by you</p>
      {/if}
    </div>
  </li>
{/snippet}

<div class="flex flex-col gap-5">
  <div class="relative flex flex-col gap-8">
    {#if podium[0]}<Backdrop kind={data.kind} id={podium[0].id} />{/if}
    <header class="flex flex-wrap items-end justify-between gap-5">
      <div class="flex flex-col gap-1">
        <h1>Charts</h1>
        <p class="text-cloud">
          What everyone played in the last {data.days} days, by listeners.{data.days === 7
            ? " Changes are in plays, against the week before."
            : ""}
        </p>
      </div>
      <div class="flex flex-wrap gap-3">
        <Filter
          label="Kind"
          options={kinds.map(({ kind, name }) => ({
            href: withQuery(page.url, { kind, page: null }),
            name,
            current: kind === data.kind,
          }))}
        />
        <Filter
          label="Days"
          options={[7, 30].map((days) => ({
            href: withQuery(page.url, { days, page: null }),
            name: `${days} days`,
            current: days === data.days,
          }))}
        />
      </div>
    </header>

    {#if data.items.length === 0}
      <Empty>
        {data.page === 1
          ? `Nothing was played in these ${data.days} days.`
          : "The chart ends before."}
      </Empty>
    {/if}

    {#if podium.length > 0}
      <ol class="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {#each podium as item, index (item.id)}{@render place(item, index)}{/each}
      </ol>
    {/if}
  </div>

  <div class={["grid items-start gap-5", sides.length > 0 && "lg:grid-cols-[2fr_1fr]"]}>
    {#if rest.length > 0}
      <section class="card min-w-0" aria-label="The chart from place {start}">
        {#if data.signedIn && known > 0}
          <p class="flex items-center gap-2 px-2 pb-3 text-small text-cloud">
            <Headphones size={16} class="shrink-0 text-smoke" aria-hidden="true" />
            You played {known} of these {data.items.length}.
          </p>
        {/if}
        <ol class="flex flex-col" {start}>
          {#each rest as item, index (item.id)}
            <li
              class="flex items-center gap-2 rounded-lg py-2 hover:bg-graphite sm:gap-3 sm:px-2"
              {@attach tinted}
            >
              <span class="w-5 shrink-0 text-right text-small text-smoke tabular-nums sm:w-7">
                {start + index}
              </span>
              <Art kind={data.kind} id={item.id} size={48} />
              <span class="min-w-0 flex-1">
                <a class="quiet-link block truncate text-white" href="/{one}/{item.id}">
                  {item.name}
                </a>
                <span class="block truncate text-small text-cloud">
                  {[item.artist, item.yours > 0 && `${count(item.yours)} by you`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span class="hidden w-14 shrink-0 text-right text-caption tabular-nums sm:block">
                {@render change(item)}
              </span>
              <span class="shrink-0 text-right tabular-nums sm:w-24">
                <span class="block text-small text-silver">
                  {plural(item.listeners, "listener")}
                </span>
                <span class="block text-caption text-smoke">{plural(item.plays, "play")}</span>
              </span>
              <span
                class="hidden h-1.5 w-16 shrink-0 rounded-full bg-ash sm:block"
                aria-hidden="true"
              >
                <span
                  class="block h-full rounded-full bg-(--tint,var(--color-accent))"
                  style:width="{(item.listeners / most) * 100}%"
                ></span>
              </span>
            </li>
          {/each}
        </ol>
      </section>
    {/if}
    {#if sides.length > 0}
      <div class={["grid min-w-0 gap-5", rest.length === 0 && "lg:col-span-2 lg:grid-cols-3"]}>
        {#each sides as side (side.title)}
          <section class="card flex min-w-0 flex-col gap-3">
            <div>
              <Title icon={side.icon}>{side.title}</Title>
              <p class="mt-1 text-caption text-smoke">{side.note}</p>
            </div>
            <ol class="flex flex-col gap-3">
              {#each side.items as item (item.id)}
                <li class="flex items-center gap-3">
                  <Art kind={data.kind} id={item.id} size={40} />
                  <span class="min-w-0 flex-1">
                    <a
                      class="quiet-link block truncate text-small text-white"
                      href="/{one}/{item.id}"
                    >
                      {item.name}
                    </a>
                    {#if item.artist}
                      <span class="block truncate text-caption text-cloud">{item.artist}</span>
                    {/if}
                  </span>
                  <span class="shrink-0 text-small text-silver tabular-nums">{item.value}</span>
                </li>
              {/each}
            </ol>
          </section>
        {/each}
      </div>
    {/if}
  </div>
  <Pager current={data.page} more={data.more} />
</div>
