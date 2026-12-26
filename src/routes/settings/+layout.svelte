<script lang="ts">
  import { page } from "$app/state";

  let { children } = $props();

  const pages = [
    { path: "account", name: "Account" },
    { path: "players", name: "Players" },
    { path: "apps", name: "Apps with access" },
    { path: "import", name: "Import and export" },
    { path: "corrections", name: "Corrections" },
    { path: "developer", name: "Developer" },
  ];
</script>

<div class="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
  <nav aria-label="Settings" class="flex gap-1 overflow-x-auto p-1 md:flex-col">
    {#each pages as { path, name } (path)}
      {const current = $derived(page.url.pathname === `/settings/${path}`)}
      <a
        href="/settings/{path}"
        aria-current={current ? "page" : undefined}
        class={[
          "rounded-full px-4 py-2 text-small font-medium whitespace-nowrap",
          current ? "bg-graphite text-accent shadow-hairline" : "text-smoke hover:text-white",
        ]}
      >
        {name}
      </a>
    {/each}
  </nav>
  <div class="flex min-w-0 flex-col gap-8">
    {@render children()}
  </div>
</div>
