<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import ChevronLeft from "phosphor-svelte/lib/CaretLeftIcon";
  import ChevronRight from "phosphor-svelte/lib/CaretRightIcon";
  import Download from "phosphor-svelte/lib/DownloadSimpleIcon";
  import Pause from "phosphor-svelte/lib/PauseIcon";
  import Play from "phosphor-svelte/lib/PlayIcon";
  import X from "phosphor-svelte/lib/XIcon";
  import { goto } from "$app/navigation";
  import { download } from "#lib/canvas.ts";
  import { drawCard } from "#lib/wrapped-card.ts";
  import type { Slide } from "#lib/wrapped.ts";
  import SlideView from "./SlideView.svelte";

  type Props = {
    username: string;
    name: string;
    /** The year or month is not over. */
    running: boolean;
    slides: Slide[];
    /** The colour and the address on the saved picture. */
    accent: string;
    address: string;
    back: string;
  };
  let { username, name, running, slides, accent, address, back }: Props = $props();

  let at = $state(0);
  let paused = $state(false);
  let saving = $state(false);

  const slide = $derived(slides[at]);
  const last = $derived(at === slides.length - 1);

  const go = (step: number) => {
    at = Math.max(0, Math.min(slides.length - 1, at + step));
  };

  /** A modal dialog keeps the keyboard and screen readers inside the story. */
  function modal(dialog: HTMLDialogElement) {
    dialog.close();
    dialog.showModal();
    dialog.focus();
  }

  function keys(event: KeyboardEvent) {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === " " && !(event.target instanceof HTMLButtonElement)) paused = !paused;
    else return;
    event.preventDefault();
  }

  async function save() {
    saving = true;
    try {
      const blob = await drawCard({ username, name, running, slides, accent, address });
      download(blob, `${username}-wrapped-${name.replaceAll(" ", "-").toLowerCase()}.png`);
    } catch (error) {
      console.error(error);
      toast("The image could not be made. Try again.", "error");
    } finally {
      saving = false;
    }
  }
</script>

<svelte:window onkeydown={keys} />

<!-- A page more than a popup, and its slides have animations of their own. -->
<dialog
  open
  data-still
  {@attach modal}
  oncancel={(event) => {
    event.preventDefault();
    void goto(back);
  }}
  tabindex="-1"
  aria-label="{username}'s {name} Wrapped"
  class="fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-void outline-none"
>
  <div class="relative mx-auto flex h-full w-full max-w-[560px] flex-col gap-3 p-4">
    {#if slide}
      <div class="flex gap-1" aria-hidden="true">
        {#each slides as _, index (index)}
          <span class="h-1 flex-1 overflow-hidden rounded-md bg-white/20">
            {#if index < at || (last && index === at)}
              <span class="block h-full bg-white"></span>
            {:else if index === at}
              <!-- Its end turns the page, so reduced motion, which has no animation, never does. -->
              {#key at}
                <span
                  class="progress block h-full bg-white motion-reduce:opacity-60"
                  style:animation-play-state={paused ? "paused" : "running"}
                  onanimationend={() => go(1)}
                ></span>
              {/key}
            {/if}
          </span>
        {/each}
      </div>
    {/if}
    <div class="flex items-center justify-between gap-3">
      <p class="text-small font-medium text-white">{username} · {name}{running ? " so far" : ""}</p>
      <div class="flex gap-1">
        {#if slide && !last}
          <button type="button" class="story-button" onclick={() => (paused = !paused)}>
            {#if paused}
              <Play weight="fill" size={20} aria-hidden="true" />
            {:else}
              <Pause weight="fill" size={20} aria-hidden="true" />
            {/if}
            <span class="sr-only">{paused ? "Play" : "Pause"}</span>
          </button>
        {/if}
        <a class="story-button" href={back}>
          <X weight="bold" size={20} aria-hidden="true" /><span class="sr-only">Close</span>
        </a>
      </div>
    </div>

    {#if slide}
      <div class="relative min-h-0 flex-1">
        <!-- Taps for touch and mouse; the keyboard has the arrows and the buttons below. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="absolute inset-0 overflow-y-auto"
          onclick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            go(event.clientX - box.left < box.width / 3 ? -1 : 1);
          }}
        >
          {#key at}
            <SlideView {slide} {username} {name} />
          {/key}
        </div>
      </div>

      {#if slide.kind === "summary"}
        <button type="button" class="story-action" disabled={saving} onclick={save}>
          <Download size={18} aria-hidden="true" />
          {saving ? "Making the image…" : "Download image"}
        </button>
      {/if}
      <div class="flex items-center justify-between">
        <button type="button" class="story-button" disabled={at === 0} onclick={() => go(-1)}>
          <ChevronLeft size={24} aria-hidden="true" /><span class="sr-only">Previous slide</span>
        </button>
        <p class="text-caption text-smoke" aria-live="polite">{at + 1} of {slides.length}</p>
        <button type="button" class="story-button" disabled={last} onclick={() => go(1)}>
          <ChevronRight size={24} aria-hidden="true" /><span class="sr-only">Next slide</span>
        </button>
      </div>
    {:else}
      <p class="m-auto text-center text-silver">No plays in {name}, so there is no Wrapped.</p>
    {/if}
  </div>
</dialog>

<style>
  :global(body:has(dialog[open] .story-button)) {
    overflow: hidden;
  }
  @media (prefers-reduced-motion: no-preference) {
    .progress {
      transform-origin: left;
      animation: progress 6s linear forwards;
    }
  }
  /* Not by its width, which would lay the page out again for every frame. */
  @keyframes progress {
    from {
      transform: scaleX(0);
    }
  }
  .story-button {
    display: inline-flex;
    min-width: 44px;
    min-height: 44px;
    align-items: center;
    justify-content: center;
    border-radius: 50px;
    color: var(--color-white);
  }
  .story-button:hover {
    background: var(--color-graphite);
  }
  .story-button:disabled {
    opacity: 0.3;
  }
  .story-action {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 50px;
    background: var(--color-accent);
    color: var(--color-void);
    font-weight: 600;
  }
</style>
