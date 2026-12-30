<script lang="ts">
  import Back from "phosphor-svelte/lib/ArrowLeftIcon";
  import Forward from "phosphor-svelte/lib/ArrowRightIcon";
  import Grip from "phosphor-svelte/lib/DotsSixVerticalIcon";
  import Eye from "phosphor-svelte/lib/EyeIcon";
  import EyeSlash from "phosphor-svelte/lib/EyeSlashIcon";
  import Plus from "phosphor-svelte/lib/PlusIcon";
  import X from "phosphor-svelte/lib/XIcon";
  import { tick } from "svelte";
  import { enhance } from "$app/forms";
  import {
    type BlockType,
    blocks,
    layoutOf,
    type Placed,
    standard,
    type Width,
    widths,
  } from "#lib/blocks.ts";
  import Button from "#lib/components/Button.svelte";
  import Head from "#lib/components/Head.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import { Draft } from "#lib/draft.svelte.ts";

  let { data } = $props();

  const id = $props.id();
  const button =
    "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-smoke hover:bg-ash hover:text-white disabled:pointer-events-none disabled:opacity-30";
  const types = Object.keys(blocks) as BlockType[];
  const sizes = Object.keys(widths) as Width[];

  // A draft holds texts, so the layout is one.
  const write = (layout: Placed[]) =>
    JSON.stringify(layout.map(({ type, width, visibility }) => ({ type, width, visibility })));
  const draft = new Draft(() => ({ layout: write(layoutOf(data.layout, data.hasAbout)) }));
  const usual = $derived(write(standard(data.hasAbout)));
  const layout = $derived(JSON.parse(draft.now.layout) as Placed[]);
  const missing = $derived(types.filter((type) => !layout.some((block) => block.type === type)));

  let dragged = $state<number | null>(null);
  /** Where the dragged block would land: at which side of which block. */
  let over = $state<{ index: number; after: boolean; row: boolean } | null>(null);
  let open = $state<BlockType | null>(null);

  function set(next: Placed[]) {
    draft.changes.layout = write(next);
  }

  function change(type: BlockType, to: Partial<Placed>) {
    set(layout.map((block) => (block.type === type ? { ...block, ...to } : block)));
  }

  function move(from: number, to: number) {
    const next = [...layout];
    next.splice(to, 0, ...next.splice(from, 1));
    set(next);
  }

  async function step(index: number, by: -1 | 1) {
    const { type } = layout[index]!;
    move(index, index + by);
    // Moved in the page, the button lost the focus. At an end, only the other one works.
    await tick();
    const buttons = document.querySelectorAll<HTMLButtonElement>(
      `[id="${id}-${type}"] [data-step]:enabled`,
    );
    ([...buttons].find((one) => one.dataset.step === String(by)) ?? buttons[0])?.focus();
  }

  function aim(event: DragEvent & { currentTarget: HTMLElement }, index: number) {
    if (dragged === null) return;
    const box = event.currentTarget.getBoundingClientRect();
    const row = box.width > event.currentTarget.parentElement!.clientWidth * 0.9;
    const after = row
      ? event.clientY > box.top + box.height / 2
      : event.clientX > box.left + box.width / 2;
    over = { index, after, row };
  }

  function drop(event: DragEvent) {
    if (dragged === null) return;
    event.preventDefault();
    if (over) {
      const before = over.index + Number(over.after);
      // Taken out of its place first, it leaves those after it one earlier.
      const to = before > dragged ? before - 1 : before;
      if (to !== dragged) move(dragged, to);
    }
    dragged = over = null;
  }
</script>

<Head title="Layout" description="What your profile shows, and where." />

<h1>Layout</h1>
<p>
  These are the blocks of <a class="link" href="/user/{data.username}">your profile</a>. Choose one
  to change it, or drag it to another place. On a wide screen narrower blocks share a row, and on a
  phone every block has a row of its own.
</p>

<form method="POST" class="flex flex-col gap-8" {@attach enhance(draft.submit)}>
  <!-- The usual one is not kept, so that it goes on fitting the profile. -->
  <input type="hidden" name="layout" value={draft.now.layout === usual ? "[]" : draft.now.layout} />
  <ol
    class="arrangement gap-y-3!"
    aria-label="Blocks of your profile"
    ondragover={(event) => dragged !== null && event.preventDefault()}
    ondrop={drop}
  >
    {#each layout as { type, width, visibility }, index (type)}
      {const { name, icon: Mark } = $derived(blocks[type])}
      {const mine = $derived(visibility === "me")}
      <li
        id="{id}-{type}"
        style:--share={widths[width].share}
        class={[
          "relative rounded-xl border-2 bg-obsidian",
          open === type ? "border-accent" : "border-transparent",
          dragged === index && "opacity-40",
        ]}
        draggable="true"
        ondragstart={(event) => {
          dragged = index;
          event.dataTransfer?.setDragImage(event.currentTarget, 24, 24);
        }}
        ondragover={(event) => aim(event, index)}
        ondragend={() => (dragged = over = null)}
      >
        {#if over?.index === index && dragged !== index}
          <span
            class={[
              "pointer-events-none absolute rounded-full bg-accent",
              over.row ? "inset-x-0 h-1" : "inset-y-0 w-1",
              over.row && (over.after ? "-bottom-2.5" : "-top-2.5"),
              !over.row && (over.after ? "-right-3.5" : "-left-3.5"),
            ]}
          ></span>
        {/if}
        <div class="flex items-center pl-3">
          <Grip
            size={16}
            class="hidden shrink-0 cursor-grab text-smoke [@media(hover:hover)]:block"
            aria-hidden="true"
          />
          <button
            type="button"
            class="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left"
            aria-expanded={open === type}
            onclick={() => (open = open === type ? null : type)}
          >
            <Mark size={20} class="shrink-0 text-smoke" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate text-white">{name}</span>
            {#if mine}
              <span class="flex shrink-0 items-center gap-1 text-small text-smoke">
                <EyeSlash size={16} aria-hidden="true" />Only you
              </span>
            {/if}
            <span class="shrink-0 pr-2 text-small text-smoke tabular-nums" aria-hidden="true">
              {widths[width].short}
            </span>
          </button>
        </div>
        {#if open === type}
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 pb-3">
            <div class="flex gap-1" role="group" aria-label="Width of {name}">
              {#each sizes as size (size)}
                <button
                  type="button"
                  aria-pressed={size === width}
                  aria-label={widths[size].name}
                  class={[
                    "min-h-9 min-w-9 rounded-full px-2 text-small tabular-nums",
                    size === width
                      ? "bg-ash text-white"
                      : "text-smoke hover:bg-ash hover:text-white",
                  ]}
                  onclick={() => change(type, { width: size })}
                >
                  {widths[size].short}
                </button>
              {/each}
            </div>
            <div class="flex">
              <button
                type="button"
                class={button}
                data-step="-1"
                disabled={index === 0}
                aria-label="Move {name} earlier"
                onclick={() => step(index, -1)}
              >
                <Back size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                class={button}
                data-step="1"
                disabled={index === layout.length - 1}
                aria-label="Move {name} later"
                onclick={() => step(index, 1)}
              >
                <Forward size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                class={button}
                aria-pressed={mine}
                aria-label="Only you see {name}"
                onclick={() => change(type, { visibility: mine ? "everyone" : "me" })}
              >
                {#if mine}
                  <EyeSlash size={18} aria-hidden="true" />
                {:else}
                  <Eye size={18} aria-hidden="true" />
                {/if}
              </button>
              <button
                type="button"
                class={button}
                disabled={layout.length === 1}
                aria-label="Remove {name}"
                onclick={() => set(layout.filter((block) => block.type !== type))}
              >
                <X weight="bold" size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        {/if}
      </li>
    {/each}
  </ol>

  {#if missing.length > 0}
    <section class="flex flex-col gap-3" aria-labelledby="{id}-more">
      <h2 id="{id}-more">Add a block</h2>
      <div class="flex flex-wrap gap-2">
        {#each missing as type (type)}
          <Button
            small
            onclick={() => {
              set([...layout, { type, width: "full", visibility: "everyone" }]);
              open = type;
            }}
          >
            <Plus weight="bold" size={16} aria-hidden="true" />{blocks[type].name}
          </Button>
        {/each}
      </div>
      <p class="text-small text-cloud">A block does not show while there is nothing in it.</p>
    </section>
  {/if}
  <p class="text-small text-cloud">
    The eye keeps a block to yourself. Your pins, eras, about text, shouts, loved tracks and list of
    playlists are then closed to others everywhere, until you open or remove the block or go back to
    the standard layout. A public playlist still opens by its own link. Blocks made from your plays,
    such as Top artists, only leave your profile: others still find those numbers in your library
    and report. To hide your plays too,
    <a class="link" href="/settings/account">make the profile private</a>.
  </p>
  {#if draft.now.layout !== usual}
    <div>
      <Button variant="ghost" onclick={() => (draft.changes.layout = usual)}>
        Back to the standard layout
      </Button>
    </div>
  {/if}
  <SaveBar {draft} />
</form>
