<script lang="ts">
  import type { Icon } from "#lib/icon.ts";
  import { showCurrent } from "#lib/scroll.ts";
  import { slider } from "#lib/slide.ts";

  /** Goes between pages. For changing what one page shows there is Filter. */
  type Props = {
    label: string;
    tabs: { href: string; name: string; icon: Icon; current: boolean }[];
    class?: string;
  };
  let { label, tabs, class: extra }: Props = $props();

  const slide = slider();
</script>

<nav
  aria-label={label}
  data-sveltekit-reset="false"
  class={["relative isolate flex gap-1 overflow-x-auto p-1 [scrollbar-width:none]", extra]}
  {@attach (nav) => showCurrent(nav, tabs)}
>
  {#each tabs as tab (tab.href)}
    {const Shown = $derived(tab.icon)}
    <a
      href={tab.href}
      aria-current={tab.current ? "page" : undefined}
      class={[
        "relative flex shrink-0 items-center gap-2 rounded-button px-4 py-2 text-small font-medium whitespace-nowrap transition-colors motion-reduce:transition-none",
        tab.current ? "text-accent" : "text-smoke hover:text-white",
      ]}
    >
      {#if tab.current}
        <span
          class="absolute top-0 left-0 -z-10 h-full w-full rounded-button bg-graphite shadow-hairline"
          {@attach slide}
        ></span>
      {/if}
      <Shown weight={tab.current ? "fill" : undefined} size={18} aria-hidden="true" />{tab.name}
    </a>
  {/each}
</nav>
