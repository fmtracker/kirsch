<script lang="ts">
  import { showCurrent } from "#lib/scroll.ts";

  /** Changes what a page shows. For going to another page there is Tabs. */
  type Props = { label: string; options: { href: string; name: string; current: boolean }[] };
  let { label, options }: Props = $props();
</script>

<nav
  aria-label={label}
  class="relative flex w-fit max-w-full gap-0.5 overflow-x-auto [scrollbar-width:none] rounded-lg bg-carbon p-1 shadow-hairline"
  {@attach (nav) => showCurrent(nav, options)}
>
  {#each options as option (option.href)}
    <a
      href={option.href}
      aria-current={option.current ? "true" : undefined}
      class={[
        "rounded-md px-3 py-1.5 text-small whitespace-nowrap",
        option.current ? "bg-ash text-white" : "text-cloud hover:text-white",
      ]}
    >
      {option.name}
    </a>
  {/each}
</nav>
