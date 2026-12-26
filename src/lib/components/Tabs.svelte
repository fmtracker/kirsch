<script lang="ts">
  import type { Icon } from "#lib/icon.ts";
  import { showCurrent } from "#lib/scroll.ts";

  /** Goes between pages. For changing what one page shows there is Filter. */
  type Props = {
    label: string;
    tabs: { href: string; name: string; icon: Icon; current: boolean }[];
    class?: string;
  };
  let { label, tabs, class: extra }: Props = $props();
</script>

<nav
  aria-label={label}
  class={["relative flex gap-1 overflow-x-auto p-1 [scrollbar-width:none]", extra]}
  {@attach (nav) => showCurrent(nav, tabs)}
>
  {#each tabs as tab (tab.href)}
    <a
      href={tab.href}
      aria-current={tab.current ? "page" : undefined}
      class={[
        "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-small font-medium whitespace-nowrap",
        tab.current ? "bg-graphite text-accent shadow-hairline" : "text-smoke hover:text-white",
      ]}
    >
      <tab.icon size={18} aria-hidden="true" />{tab.name}
    </a>
  {/each}
</nav>
