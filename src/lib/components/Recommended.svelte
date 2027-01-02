<script lang="ts">
  import Art from "./Art.svelte";
  import LoveButton from "./LoveButton.svelte";

  type Entry = {
    item: { id: number; name: string; artist?: string | undefined };
    because_genres: string[];
  };
  /** With a genre only what was found by it shows. The rest stays, so that it remembers its love. */
  type Props = { kind: "artists" | "tracks"; items: Entry[]; genre?: string | undefined };
  let { kind, items, genre }: Props = $props();

  const one = $derived(kind === "artists" ? "artist" : "track");
</script>

<ul class="card grid gap-x-5 md:grid-cols-2">
  {#each items as entry (entry.item.id)}
    <li
      hidden={genre !== undefined && !entry.because_genres.includes(genre)}
      class="flex min-w-0 items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite"
    >
      <Art {kind} id={entry.item.id} size={48} />
      <span class="min-w-0 flex-1">
        <a class="quiet-link block truncate text-white" href="/{one}/{entry.item.id}">
          {entry.item.name}
        </a>
        {#if entry.item.artist}
          <span class="block truncate text-small text-cloud">{entry.item.artist}</span>
        {/if}
        {#if entry.because_genres.length > 0}
          <span class="block truncate text-caption text-smoke">
            Because you play {entry.because_genres.slice(0, 3).join(", ")}
          </span>
        {/if}
      </span>
      <LoveButton {kind} id={entry.item.id} loved={false} name={entry.item.name} />
    </li>
  {/each}
</ul>
