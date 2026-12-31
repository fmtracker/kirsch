<script lang="ts">
  import type { ComponentProps, Snippet } from "svelte";
  import { pointAt } from "#lib/tip.ts";
  import Button from "./Button.svelte";
  import MusicSearch from "./MusicSearch.svelte";

  /** A small button, and a popup that points at it where albums or tracks are found. */
  type Props = {
    name: string;
    kind: ComponentProps<typeof MusicSearch>["kind"];
    onadd: ComponentProps<typeof MusicSearch>["onadd"];
    children: Snippet;
  };
  let { name, kind, onadd, children }: Props = $props();

  const id = $props.id();
  /** Each time it opens it is empty again. */
  let opened = $state(0);
</script>

<Button small variant="ghost" popovertarget={id} aria-label={name}>
  {@render children()}
</Button>
<div
  {id}
  popover="auto"
  role="dialog"
  aria-label={name}
  class="popup pointing w-[min(22rem,calc(100vw-2rem))] p-3 [position-area:bottom] [&_.card]:max-h-72 [&_.card]:overflow-y-auto [&_.card]:bg-transparent [&_.card]:p-0"
  {@attach pointAt(() => document.querySelector(`[popovertarget="${id}"]`))}
  onbeforetoggle={(event) => {
    if (event.newState === "open") opened += 1;
  }}
  ontoggle={(event) => {
    if (event.newState === "open") event.currentTarget.querySelector("input")?.focus();
  }}
>
  {#if opened > 0}
    {#key opened}
      <MusicSearch {kind} has={new Set()} {onadd} />
    {/key}
  {/if}
</div>
