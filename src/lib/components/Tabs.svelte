<script lang="ts">
  type Props = { label: string; tabs: { href: string; name: string; current: boolean }[] };
  let { label, tabs }: Props = $props();
</script>

<nav aria-label={label} class="flex gap-1 overflow-x-auto p-1">
  {#each tabs as tab (tab.href)}
    <a
      href={tab.href}
      aria-current={tab.current ? "page" : undefined}
      class={[
        "rounded-full px-4 py-2 text-small font-medium whitespace-nowrap",
        tab.current ? "bg-graphite text-accent shadow-hairline" : "text-smoke hover:text-white",
      ]}
    >
      {tab.name}
    </a>
  {/each}
</nav>
