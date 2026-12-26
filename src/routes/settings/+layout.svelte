<script lang="ts">
  import { page } from "$app/state";
  import Tabs from "#lib/components/Tabs.svelte";

  let { children } = $props();

  const pages = [
    { path: "profile", name: "Profile" },
    { path: "account", name: "Account" },
    { path: "players", name: "Players" },
    { path: "apps", name: "Apps with access" },
    { path: "import", name: "Import and export" },
    { path: "corrections", name: "Corrections" },
    { path: "developer", name: "Developer" },
  ];
</script>

<div class="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
  <Tabs
    label="Settings"
    class="md:flex-col"
    tabs={pages.map(({ path, name }) => ({
      href: `/settings/${path}`,
      name,
      current: page.url.pathname === `/settings/${path}`,
    }))}
  />
  <div class="flex min-w-0 flex-col gap-5">
    {@render children()}
  </div>
</div>
