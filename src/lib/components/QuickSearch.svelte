<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { nameOf, type Person } from "#lib/people.ts";
  import Art from "./Art.svelte";
  import Avatar from "./Avatar.svelte";

  type Found = { id: number; name: string; artist?: { name: string } };
  type Results = {
    artists: Found[];
    albums: Found[];
    tracks: Found[];
    users: Person[];
  };
  type Option = {
    href: string;
    name: string;
    sub: string;
    art?: { kind: "albums" | "artists" | "tracks"; id: number };
    person?: Person;
  };

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let query = $state("");
  let options = $state<Option[]>([]);
  let selected = $state(-1);
  let status = $state("");
  let timer: ReturnType<typeof setTimeout>;
  let inFlight: AbortController | undefined;

  export function open() {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
  }

  function toOptions(found: Results): Option[] {
    return [
      ...found.artists.map((a) => ({
        href: `/artist/${a.id}`,
        name: a.name,
        sub: "Artist",
        art: { kind: "artists" as const, id: a.id },
      })),
      ...found.albums.map((a) => ({
        href: `/album/${a.id}`,
        name: a.name,
        sub: `Album by ${a.artist?.name}`,
        art: { kind: "albums" as const, id: a.id },
      })),
      ...found.tracks.map((t) => ({
        href: `/track/${t.id}`,
        name: t.name,
        sub: `Track by ${t.artist?.name}`,
        art: { kind: "tracks" as const, id: t.id },
      })),
      ...found.users.map((u) => ({
        href: `/user/${u.username}`,
        name: nameOf(u),
        sub: u.display_name ? `Listener @${u.username}` : "Listener",
        person: u,
      })),
    ];
  }

  function search() {
    clearTimeout(timer);
    inFlight?.abort();
    selected = -1;
    const q = query.trim();
    if (!q) {
      options = [];
      status = "";
      return;
    }
    timer = setTimeout(async () => {
      inFlight = new AbortController();
      try {
        const response = await fetch(`/api/search?${new URLSearchParams({ q })}`, {
          signal: inFlight.signal,
        });
        if (!response.ok) throw new Error(((await response.json()) as { message: string }).message);
        options = toOptions((await response.json()) as Results);
        status = options.length === 0 ? "Nothing found" : "";
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        options = [];
        status = cause instanceof Error ? cause.message : "Search failed";
      }
    }, 150);
  }

  async function follow(href: string) {
    dialog.close();
    await goto(href);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      selected = options.length
        ? (selected + step + options.length + (selected < 0 && step < 0 ? 1 : 0)) % options.length
        : -1;
      document.getElementById(`quick-${selected}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = options[selected];
      if (option) void follow(option.href);
      else if (query.trim()) void follow(`/search?${new URLSearchParams({ q: query.trim() })}`);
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

<dialog
  bind:this={dialog}
  aria-label="Search"
  closedby="any"
  class="mt-[10vh] w-[min(36rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-3 shadow-raised"
>
  <input
    bind:this={input}
    bind:value={query}
    oninput={search}
    {onkeydown}
    type="search"
    class="input"
    placeholder="Artists, albums, tracks, listeners"
    aria-label="Search {page.data.site.name}"
    role="combobox"
    aria-expanded={options.length > 0}
    aria-controls="quick-results"
    aria-activedescendant={selected < 0 ? undefined : `quick-${selected}`}
    autocomplete="off"
    spellcheck="false"
  />
  <ul
    id="quick-results"
    role="listbox"
    aria-label="Results"
    class="mt-2 max-h-[60vh] overflow-y-auto"
  >
    {#each options as option, index (option.href)}
      <li id="quick-{index}" role="option" aria-selected={index === selected}>
        <a
          href={option.href}
          tabindex="-1"
          class={[
            "flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite",
            index === selected && "bg-graphite",
          ]}
          onclick={() => dialog.close()}
        >
          {#if option.art}
            <Art kind={option.art.kind} id={option.art.id} size={36} />
          {:else if option.person}
            <Avatar person={option.person} size={36} />
          {:else}
            <span class="h-9 w-9 shrink-0 rounded-full bg-graphite"></span>
          {/if}
          <span class="min-w-0">
            <span class="block truncate text-white">{option.name}</span>
            <span class="block truncate text-caption text-smoke">{option.sub}</span>
          </span>
        </a>
      </li>
    {/each}
  </ul>
  <p class="px-2 py-1 text-small text-cloud" role="status">{status}</p>
</dialog>
