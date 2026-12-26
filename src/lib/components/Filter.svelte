<script lang="ts">
  import { showCurrent } from "#lib/scroll.ts";
  import { slider } from "#lib/slide.ts";

  /** Changes what a page shows. For going to another page there is Tabs. */
  type Props = { label: string; options: { href: string; name: string; current: boolean }[] };
  let { label, options }: Props = $props();

  const slide = slider();
</script>

<nav
  aria-label={label}
  data-sveltekit-reset="false"
  class="relative isolate flex w-fit max-w-full gap-0.5 overflow-x-auto [scrollbar-width:none] rounded-lg bg-carbon p-1 shadow-hairline"
  {@attach (nav) => showCurrent(nav, options)}
>
  {#each options as option (option.name)}
    <a
      href={option.href}
      aria-current={option.current ? "true" : undefined}
      class={[
        "relative rounded-md px-3 py-1.5 text-small whitespace-nowrap transition-colors motion-reduce:transition-none",
        option.current ? "text-white" : "text-cloud hover:text-white",
      ]}
    >
      {#if option.current}
        <span
          class="absolute top-0 left-0 -z-10 h-full w-full rounded-md bg-ash"
          {@attach slide}
        ></span>
      {/if}
      {option.name}
    </a>
  {/each}
</nav>
