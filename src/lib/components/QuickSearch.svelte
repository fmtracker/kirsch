<script lang="ts">
  import History from "phosphor-svelte/lib/ClockCounterClockwiseIcon";
  import Compass from "phosphor-svelte/lib/CompassIcon";
  import Search from "phosphor-svelte/lib/MagnifyingGlassIcon";
  import Tag from "phosphor-svelte/lib/TagIcon";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import type { Icon } from "#lib/icon.ts";
  import { nameOf, type Person } from "#lib/people.ts";
  import { destinations, fit, placesFor } from "#lib/places.ts";
  import Art from "./Art.svelte";
  import Avatar from "./Avatar.svelte";

  type Found = { id: number; name: string; artist?: { name: string } };
  type Results = Record<"artists" | "albums" | "tracks" | "genres", Found[]> & {
    users: Person[];
    similar: boolean;
  };
  type Option = {
    href: string;
    name: string;
    sub: string;
    art?: { kind: "albums" | "artists" | "tracks"; id: number };
    person?: Person;
  };
  type Group = { name: string; icon: Icon; options: Option[]; similar?: boolean };

  const mostRecent = 6;

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let query = $state("");
  /** What was found last, and for what. It stays while the next is on its way. */
  let found = $state.raw<{ for: string; groups: Group[] }>({ for: "", groups: [] });
  let recent = $state.raw<Option[]>([]);
  /** Null until someone moves: then it is the best match, once that is known. */
  let moved = $state<number | null>(null);
  let problem = $state("");
  let timer: ReturnType<typeof setTimeout>;
  let inFlight: AbortController | undefined;

  const typed = $derived(query.trim());
  const places = $derived(
    destinations(page.data.username ?? null, page.data.me?.is_admin ?? false),
  );
  const rank = ({ options, similar }: Group) => (similar ? 3 : fit(options[0]!.name, typed));
  const groups = $derived.by((): Group[] => {
    if (!typed)
      return [
        { name: "Recent", icon: History, options: recent },
        { name: "Go to", icon: Compass, options: places.slice(0, 6) },
      ].filter(({ options }) => options.length > 0);
    const pages = {
      name: "Pages",
      icon: Compass,
      options: placesFor(places, typed).slice(0, 4),
    };
    return (
      [...found.groups, pages]
        .filter(({ options }) => options.length > 0)
        // The kind whose first name fits best leads, and guesses are last; the others keep their order.
        .toSorted((a, b) => rank(a) - rank(b))
    );
  });
  const options = $derived<Option[]>([
    ...groups.flatMap((group) => group.options),
    ...(typed ? [{ href: `/search?${new URLSearchParams({ q: typed })}`, name: "", sub: "" }] : []),
  ]);
  const settled = $derived(found.for === typed);
  // Enter before the answer is here must not open what was found for something else.
  const selected = $derived(moved ?? (typed ? (settled ? 0 : options.length - 1) : -1));
  const status = $derived(
    problem || (typed && settled && groups.length === 0 ? `Nothing found for “${typed}”` : ""),
  );

  const recentKey = () => `search-recent:${page.data.username ?? ""}`;

  export function open() {
    if (dialog.open) return;
    try {
      recent = JSON.parse(localStorage.getItem(recentKey()) ?? "[]") as Option[];
    } catch {
      recent = [];
    }
    moved = null;
    dialog.showModal();
    input.select();
  }

  function remember(options: Option[]) {
    recent = options;
    try {
      localStorage.setItem(recentKey(), JSON.stringify(options));
    } catch {
      // Without a place to keep them, there are none next time.
    }
  }

  function choose(option: Option) {
    dialog.close();
    // Pages are quick to type again, and are listed anyway.
    if (
      ![recent, ...found.groups.map((group) => group.options)].some((all) => all.includes(option))
    )
      return;
    const { href, name, sub, art, person } = option;
    const others = recent.filter((one) => one.href !== href);
    remember([{ href, name, sub, art, person }, ...others].slice(0, mostRecent));
  }

  function toGroups({ artists, albums, tracks, similar, users, genres }: Results): Group[] {
    const music = (
      kind: "albums" | "artists" | "tracks",
      path: string,
      items: Found[],
      what: string,
    ) =>
      items.map(({ id, name, artist }) => ({
        href: `/${path}/${id}`,
        name,
        sub: kind === "artists" ? what : `${what} by ${artist?.name}`,
        art: { kind, id },
      }));
    return [
      {
        name: similar ? "Similar artists" : "Artists",
        similar,
        icon: Tag,
        options: music("artists", "artist", artists, "Artist"),
      },
      {
        name: similar ? "Similar albums" : "Albums",
        similar,
        icon: Tag,
        options: music("albums", "album", albums, "Album"),
      },
      {
        name: similar ? "Similar tracks" : "Tracks",
        similar,
        icon: Tag,
        options: music("tracks", "track", tracks, "Track"),
      },
      {
        name: "Listeners",
        icon: Tag,
        options: users.map((person) => ({
          href: `/user/${person.username}`,
          name: nameOf(person),
          sub: person.display_name ? `Listener @${person.username}` : "Listener",
          person,
        })),
      },
      {
        name: "Genres",
        icon: Tag,
        options: genres.map(({ id, name }) => ({ href: `/genres/${id}`, name, sub: "Genre" })),
      },
    ];
  }

  function search() {
    clearTimeout(timer);
    inFlight?.abort();
    moved = null;
    problem = "";
    const q = typed;
    if (!q) {
      found = { for: "", groups: [] };
      return;
    }
    timer = setTimeout(async () => {
      inFlight = new AbortController();
      try {
        const response = await fetch(`/api/search?${new URLSearchParams({ q })}`, {
          signal: inFlight.signal,
        });
        if (!response.ok) throw new Error(((await response.json()) as { message: string }).message);
        found = { for: q, groups: toGroups((await response.json()) as Results) };
        moved = null;
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        found = { for: q, groups: [] };
        problem = cause instanceof Error ? cause.message : "Search failed";
      }
    }, 150);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      moved =
        selected < 0 && step < 0
          ? options.length - 1
          : (selected + step + options.length) % options.length;
      document.getElementById(`quick-${moved}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      const option = options[selected];
      if (!option) return;
      choose(option);
      void goto(option.href);
    }
  }

  function shortcut(event: KeyboardEvent) {
    const typing =
      event.target instanceof HTMLElement &&
      (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName));
    if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
      event.preventDefault();
      open();
    }
  }
</script>

<svelte:window onkeydown={shortcut} />

{#snippet row(option: Option, index: number, Mark: Icon)}
  <a
    id="quick-{index}"
    role="option"
    aria-selected={index === selected}
    href={option.href}
    tabindex="-1"
    class={[
      "flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-graphite",
      index === selected && "bg-graphite",
    ]}
    onclick={() => choose(option)}
  >
    {#if option.art}
      <Art kind={option.art.kind} id={option.art.id} size={36} />
    {:else if option.person}
      <Avatar person={option.person} size={36} />
    {:else}
      <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-carbon text-smoke">
        <Mark size={18} aria-hidden="true" />
      </span>
    {/if}
    <span class="min-w-0">
      {#if option.name}
        <span class="block truncate text-white">{option.name}</span>
        {#if option.sub}
          <span class="block truncate text-caption text-smoke">{option.sub}</span>
        {/if}
      {:else}
        <span class="block truncate text-white">See everything for “{typed}”</span>
      {/if}
    </span>
  </a>
{/snippet}

<dialog
  bind:this={dialog}
  aria-label="Search"
  closedby="any"
  class="mt-[10vh] w-[min(40rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-3 shadow-raised max-sm:mt-4"
>
  <input
    bind:this={input}
    bind:value={query}
    oninput={search}
    {onkeydown}
    type="search"
    class="input"
    placeholder="Search music, people and pages"
    aria-label="Search {page.data.site.name}"
    role="combobox"
    aria-expanded={options.length > 0}
    aria-controls="quick-results"
    aria-activedescendant={selected < 0 ? undefined : `quick-${selected}`}
    autocomplete="off"
    spellcheck="false"
  />
  <div
    id="quick-results"
    role="listbox"
    aria-label="Results"
    class={["mt-2 max-h-[60vh] overflow-y-auto", !settled && "opacity-60"]}
  >
    {#each groups as { name, icon, options: rows }, at (name)}
      {const before = $derived(
        groups.slice(0, at).reduce((sum, group) => sum + group.options.length, 0),
      )}
      <div role="group" aria-label={name}>
        <p class="px-2 pt-3 pb-1 text-caption font-medium text-smoke" aria-hidden="true">{name}</p>
        {#each rows as option, index (option.href)}
          {@render row(option, before + index, icon)}
        {/each}
      </div>
    {/each}
    {#if typed}
      <div class="mt-2 border-t border-ash pt-2">
        {@render row(options.at(-1)!, options.length - 1, Search)}
      </div>
    {/if}
  </div>
  <p class={["px-2 text-small text-cloud", status && "py-2"]} role="status">{status}</p>
  <div class="flex items-center gap-4 px-2 pt-2 text-caption text-smoke">
    <span class="flex items-center gap-1.5 [@media(hover:none)]:hidden" aria-hidden="true">
      <kbd class="key">↑</kbd><kbd class="key">↓</kbd> to move, <kbd class="key">Enter</kbd> to open
    </span>
    {#if !typed && recent.length > 0}
      <button type="button" class="link ml-auto" onclick={() => remember([])}>Clear recent</button>
    {/if}
  </div>
</dialog>
