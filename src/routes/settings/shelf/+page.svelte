<script lang="ts">
  import Down from "phosphor-svelte/lib/ArrowDownIcon";
  import Up from "phosphor-svelte/lib/ArrowUpIcon";
  import X from "phosphor-svelte/lib/XIcon";
  import { tick } from "svelte";
  import { enhance } from "$app/forms";
  import Art from "#lib/components/Art.svelte";
  import Head from "#lib/components/Head.svelte";
  import MusicSearch from "#lib/components/MusicSearch.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import { Draft } from "#lib/draft.svelte.ts";

  let { data } = $props();

  type Pin = { id: number; title: string; artist: { name: string }; note: string | null };

  const most = 12;
  const id = $props.id();
  const button =
    "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-smoke hover:bg-ash hover:text-white disabled:pointer-events-none disabled:opacity-30";

  // A draft holds texts, so the pins are one.
  const write = (albums: Pin[], track: Pin | null) => {
    const plain = ({ id, title, artist, note }: Pin) => ({
      id,
      title,
      artist: { name: artist.name },
      note: note || null,
    });
    return JSON.stringify({ albums: albums.map(plain), track: track && plain(track) });
  };
  const draft = new Draft(() => ({ pins: write(data.pins.albums, data.pins.track) }));
  const pins = $derived(JSON.parse(draft.now.pins) as { albums: Pin[]; track: Pin | null });

  function setAlbums(albums: Pin[]) {
    draft.changes.pins = write(albums, pins.track);
  }
  function setTrack(track: Pin | null) {
    draft.changes.pins = write(pins.albums, track);
  }

  async function move(index: number, step: -1 | 1) {
    const albums = [...pins.albums];
    const [album] = albums.splice(index, 1);
    albums.splice(index + step, 0, album!);
    setAlbums(albums);
    // Moved in the page, the button lost the focus. At an end, only the other one works.
    await tick();
    const buttons = document.querySelectorAll<HTMLButtonElement>(
      `[id="${id}-${album!.id}"] [data-step]:enabled`,
    );
    ([...buttons].find((one) => one.dataset.step === String(step)) ?? buttons[0])?.focus();
  }
</script>

<Head title="Shelf" description="The albums and the song on your profile." />

{#snippet row(kind: "albums" | "tracks", pin: Pin, onnote: (note: string) => void)}
  <Art {kind} id={pin.id} size={56} />
  <div class="min-w-0 flex-1">
    <p class="truncate text-white">{pin.title}</p>
    <p class="truncate text-small text-cloud">{pin.artist.name}</p>
    <textarea
      class="input mt-2"
      rows="2"
      maxlength={300}
      aria-label="Your words about {pin.title}"
      placeholder="Why it matters to you"
      bind:value={() => pin.note ?? "", onnote}
    ></textarea>
  </div>
{/snippet}

<h1>Shelf</h1>
<p>What you pin here shows at the top of your profile, with your words about it.</p>

<form method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  <input type="hidden" name="pins" value={draft.now.pins} />
  <section class="card flex flex-col gap-4" aria-labelledby="{id}-song">
    <h2 id="{id}-song">Song of my life</h2>
    {#if pins.track}
      {const track = $derived(pins.track)}
      <div class="flex items-start gap-3">
        {@render row("tracks", track, (note) => setTrack({ ...track, note }))}
        <button
          type="button"
          class={button}
          aria-label="Remove {track.title}"
          onclick={() => setTrack(null)}
        >
          <X weight="bold" size={18} aria-hidden="true" />
        </button>
      </div>
    {:else}
      <MusicSearch
        kind="tracks"
        has={new Set()}
        onadd={({ id, name, artist }) =>
          setTrack({ id, title: name, artist: { name: artist?.name ?? "" }, note: null })
        }
      />
    {/if}
  </section>

  <section class="card flex flex-col gap-4" aria-labelledby="{id}-albums">
    <h2 id="{id}-albums">Albums</h2>
    {#if pins.albums.length > 0}
      <ol class="flex flex-col gap-4">
        {#each pins.albums as album, index (album.id)}
          <li id="{id}-{album.id}" class="flex items-start gap-3">
            {@render row("albums", album, (note) =>
              setAlbums(pins.albums.map((one) => (one.id === album.id ? { ...one, note } : one))),
            )}
            <div class="flex max-sm:flex-col">
              <button
                type="button"
                class={button}
                data-step="-1"
                disabled={index === 0}
                aria-label="Move {album.title} up"
                onclick={() => move(index, -1)}
              >
                <Up size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                class={button}
                data-step="1"
                disabled={index === pins.albums.length - 1}
                aria-label="Move {album.title} down"
                onclick={() => move(index, 1)}
              >
                <Down size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                class={button}
                aria-label="Remove {album.title}"
                onclick={() => setAlbums(pins.albums.filter((one) => one.id !== album.id))}
              >
                <X weight="bold" size={18} aria-hidden="true" />
              </button>
            </div>
          </li>
        {/each}
      </ol>
    {/if}
    {#if pins.albums.length >= most}
      <p class="text-small text-cloud">The shelf is full. It holds {most} albums.</p>
    {/if}
    <MusicSearch
      kind="albums"
      has={new Set(pins.albums.map((album) => album.id))}
      full={pins.albums.length >= most}
      onadd={({ id, name, artist }) =>
        setAlbums([
          ...pins.albums,
          { id, title: name, artist: { name: artist?.name ?? "" }, note: null },
        ])
      }
    />
  </section>
  <SaveBar {draft} />
</form>
